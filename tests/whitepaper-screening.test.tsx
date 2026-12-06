import { afterAll, beforeAll, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";
import { build } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { developmentQuizV5 as quiz } from "../fixtures/development-v5";
import { developmentQuizV4 as previous } from "../fixtures/development-v4";
import { scoreQuiz, validateDefinition, publicQuiz } from "../worker/engine";
import { isAdvancedTopic } from "../shared/screening";
import { Result } from "../src/App";
import { Matrix } from "../src/components";
import { getResultRole } from "../src/roles";
import type { Answer, Receipt, Statistics } from "../shared/types";

const answers = (m = 4, a = 4): Answer[] =>
  quiz.questions.map((q) => ({
    question_id: q.question_id,
    option_id:
      q.axis === "background"
        ? q.options[0].option_id
        : Number(q.level_tag[1]) <= (q.axis === "M" ? m : a)
          ? (q.correct_option_id ?? "yes")
          : q.type === "self_report"
            ? "no_experience"
            : q.options.find(
                (o) =>
                  o.option_id !== q.correct_option_id &&
                  o.option_id !== "unknown",
              )!.option_id,
  }));
const highOnly = answers().map((answer, i) =>
  quiz.questions[i].axis === "background" ||
  isAdvancedTopic(quiz.questions[i].level_tag)
    ? answer
    : { ...answer, option_id: "unknown" },
);
const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8"));
const token = "isolated-whitepaper-test-authorization-value";
let mf: Miniflare;
const base = "http://localhost";
const post = (body: unknown) =>
  mf.dispatchFetch(base + "/api/submissions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const admin = (path: string) =>
  mf.dispatchFetch(base + "/api/admin/" + path, {
    headers: { Authorization: "Bearer " + token },
  });
beforeAll(async () => {
  const script = (
    await build({
      entryPoints: ["worker/index.ts"],
      write: false,
      bundle: true,
      format: "esm",
      platform: "browser",
    })
  ).outputFiles[0].text;
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script,
      compatibilityDate: config.compatibility_date,
      d1Databases: ["DB"],
      bindings: { ...config.vars, ADMIN_TOKEN: token },
    }),
  );
  const db = await mf.getD1Database("DB");
  for (const file of readdirSync("migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    await db.exec(
      readFileSync("migrations/" + file, "utf8")
        .split("\n")
        .filter((l) => l && !l.startsWith("--"))
        .join("\n"),
    );
  }
});
afterAll(async () => {
  await mf?.dispose();
});

it("現在使用 v5 開發版，規則拒絕線上高階結果與跨階必要題", async () => {
  expect(config.vars).toMatchObject({
    APP_ENV: "development",
    ACTIVE_QUIZ_VERSION: quiz.version_id,
  });
  expect([quiz.development, quiz.approved, quiz.status]).toEqual([
    true,
    false,
    "development",
  ]);
  expect(await (await mf.dispatchFetch(base + "/api/quiz")).json()).toEqual(
    publicQuiz(quiz),
  );
  expect(() => validateDefinition(quiz)).not.toThrow();
  const bad = structuredClone(quiz);
  bad.rules.A.levels.push(previous.rules.A.levels[2]);
  expect(() => validateDefinition(bad)).toThrow();
  const mixed = structuredClone(quiz);
  mixed.rules.M.levels[0].conditions = [
    { kind: "min_correct", question_ids: ["M11"], count: 1 },
  ];
  expect(() => validateDefinition(mixed)).toThrow();
});
it.each([0, 1, 2, 3, 4].flatMap((m) => [1, 2, 3, 4].map((a) => [m, a])))(
  "兩軸獨立，M%s × A%s 依線上上限呈現",
  (m, a) => {
    expect(scoreQuiz(quiz, answers(m, a)).position).toEqual({
      M: "M" + Math.min(m, 2),
      A: "A" + Math.min(a, 2),
    });
  },
);
it("只答高階題仍為未能判定，前階答錯與略過各自處理", () => {
  const alone = scoreQuiz(quiz, highOnly);
  expect([alone.M.status, alone.A.status, alone.position]).toEqual([
    "undetermined",
    "undetermined",
    null,
  ]);
  const gaps = answers().map((x) =>
    x.question_id === "M01"
      ? { ...x, option_id: "a" }
      : x.question_id === "A4"
        ? { ...x, option_id: "no_experience" }
        : x,
  );
  const partial = scoreQuiz(quiz, gaps);
  expect([partial.M.status, partial.A.level, partial.position]).toEqual([
    "below_minimum",
    "A1",
    null,
  ]);
  const unknown = answers().map((x, i) =>
    quiz.questions[i].axis === "background"
      ? x
      : { ...x, option_id: "unknown" },
  );
  expect(scoreQuiz(quiz, unknown).A.status).toBe("undetermined");
  expect(getResultRole(alone)).toBeUndefined();
});
it("實際提交、圖鑑對應、後台與匯出使用同一份線上推定，分版與原始作答可回查", async () => {
  const submit = {
    submission_id: crypto.randomUUID(),
    version_id: quiz.version_id,
    answers: answers(),
  };
  const res = await post(submit);
  expect(res.status).toBe(201);
  const receipt = (await res.json()) as Receipt;
  expect(receipt.result.position).toEqual({ M: "M2", A: "A2" });
  const role = getResultRole(receipt.result)!;
  expect(role.name).toBe("企劃整合師");
  const html = renderToStaticMarkup(
    <Result receipt={receipt} restart={() => {}} />,
  );
  expect(html).toContain(role.name);
  expect(html).toContain("線上最高推定至 M2、A2");
  expect(html).toContain("其中高階情境題答對 2 / 2 題");
  expect(html.match(/class="matrix-evidence"/g)).toHaveLength(14);
  expect(await (await post(submit)).json()).toEqual(receipt);
  const incomplete = await post({
    ...submit,
    submission_id: crypto.randomUUID(),
    answers: highOnly,
  });
  expect(incomplete.status).toBe(201);
  const stats = (await (await admin("statistics")).json()) as Statistics;
  expect([stats.total, stats.located, stats.unpositioned]).toEqual([2, 1, 1]);
  expect(Object.keys(stats.matrix)).toHaveLength(6);
  expect(stats.matrix["M2:A2"]).toBe(1);
  expect(stats.M.undetermined).toBe(1);
  expect(stats.A.undetermined).toBe(1);
  expect(stats.M).not.toHaveProperty("M3");
  expect(stats.A).not.toHaveProperty("A4");
  expect(stats.background.role[0].matrix).toEqual(stats.matrix);
  expect(stats.background.experience[0].A).toEqual(stats.A);
  const grid = renderToStaticMarkup(<Matrix counts={stats.matrix} />);
  expect(grid).toContain("M4 與 A4，須實務證據");
  expect(grid).toContain("M2 與 A2，1 筆");
  expect(stats.questions.find((q) => q.question_id === "M11")).toMatchObject({
    level_tag: "M4",
    correct: 2,
    denominator: 2,
  });
  expect(
    stats.questions
      .find((q) => q.question_id === "A8")
      ?.options.find((o) => o.option_id === "yes")?.count,
  ).toBe(2);
  const csv = await (await admin("export.csv")).text();
  const [header, ...rows] = csv
    .trim()
    .split("\r\n")
    .map((s) =>
      s
        .replace(/^\uFEFF/, "")
        .slice(1, -1)
        .split('","'),
    );
  const row = rows.find((r) => r[0] === submit.submission_id)!;
  for (const [key, value] of Object.entries({
    M_level: "M2",
    A_level: "A2",
    answer_M11: "b",
    answer_A8: "yes",
    rules_version: quiz.rules_version,
  }))
    expect(row[header.indexOf(key)]).toBe(value);
  expect(
    (
      (await (
        await admin("statistics?version=" + previous.version_id)
      ).json()) as Statistics
    ).total,
  ).toBe(0);
  expect(
    (
      await post({
        ...submit,
        submission_id: crypto.randomUUID(),
        version_id: previous.version_id,
      })
    ).status,
  ).toBe(409);
});
