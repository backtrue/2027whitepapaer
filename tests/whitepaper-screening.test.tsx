import { adminTestEnv, adminTestHeaders } from "./auth-helpers";
import { afterAll, beforeAll, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";
import { build } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { developmentQuizV51 as quiz } from "../fixtures/development-v5-1";
import { developmentQuizV5 as original } from "../fixtures/development-v5";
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
const admin = async (path: string) =>
  mf.dispatchFetch(base + "/api/admin/" + path, {
    headers: await adminTestHeaders(token),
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
      bindings: {
        ...config.vars,
        ACTIVE_QUIZ_VERSION: quiz.version_id,
        ...adminTestEnv(token),
      },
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

it("v5.1 逐題保留題幹、正解、選項識別碼及證據設定，沿用 v5 的判級條件", () => {
  expect(quiz.rules_version).toBe(original.rules_version);
  expect(quiz.rules).toEqual(original.rules);
  const scoringFields = (q: (typeof quiz.questions)[number]) => ({
    ...q,
    options: q.options
      .map(({ option_id, evidence }) => ({ option_id, evidence }))
      .sort((a, b) => a.option_id.localeCompare(b.option_id)),
  });
  expect(quiz.questions.map(scoringFields)).toEqual(
    original.questions.map(scoringFields),
  );
});

it("四題自評的完整經驗各在不同位置，線上兩階依實際選到的選項判級", () => {
  const reports = quiz.questions.filter((q) => q.type === "self_report");
  expect(
    new Set(
      reports.map((q) => q.options.findIndex((o) => o.option_id === "yes")),
    ),
  ).toEqual(new Set([0, 1, 2, 3]));
  const [first, second] = reports;
  for (const a of first.options) {
    for (const b of second.options) {
      const selected = answers().map((answer) => {
        if (answer.question_id === first.question_id)
          return { ...answer, option_id: a.option_id };
        if (answer.question_id === second.question_id)
          return { ...answer, option_id: b.option_id };
        return answer;
      });
      const expected =
        a.option_id !== "yes" ? null : b.option_id === "yes" ? "A2" : "A1";
      expect(scoreQuiz(quiz, selected).A.level).toBe(expected);
    }
  }
});

it("單車健檢、維修排程、專櫃投資及重複建單均有至少一個比正解更長的實質選項", () => {
  for (const id of ["M05", "M12", "M11", "A5"]) {
    const q = quiz.questions.find((item) => item.question_id === id)!;
    const length = (s: string) => [...s.replace(/\s/gu, "")].length;
    const key = q.options.find((o) => o.option_id === q.correct_option_id)!;
    expect(
      q.options.some(
        (o) => o.option_id !== "unknown" && length(o.text) > length(key.text),
      ),
    ).toBe(true);
  }
});

it("v5.1 歷史開發版，規則拒絕線上高階結果與跨階必要題", async () => {
  expect({
    ...config.vars,
    ACTIVE_QUIZ_VERSION: quiz.version_id,
  }).toMatchObject({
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
  expect(html).toContain("本測驗評估到行銷企劃與 AI 工作方法整理");
  expect(html).toContain("M2 整合企劃級");
  expect(html).toContain("A2 方法設計級");
  expect(html).not.toMatch(/初步推定|初步判定|初步測驗/);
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
        await admin("statistics?version=" + original.version_id)
      ).json()) as Statistics
    ).total,
  ).toBe(0);
  expect(
    (
      await post({
        ...submit,
        submission_id: crypto.randomUUID(),
        version_id: original.version_id,
      })
    ).status,
  ).toBe(409);
});

it("難度回饋接受 1～5 星整數，綁定完成紀錄並由匿名 CSV 讀回", async () => {
  for (const rating of [1, 2, 3, 4, 5]) {
    const receipt = (await (
      await post({
        submission_id: crypto.randomUUID(),
        version_id: quiz.version_id,
        answers: answers(),
      })
    ).json()) as Receipt;
    const response = await mf.dispatchFetch(
      `${base}/api/submissions/${receipt.submission_id}/difficulty`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: base },
        body: JSON.stringify({
          version_id: receipt.result.version_id,
          completed_at: receipt.completed_at,
          rating,
        }),
      },
    );
    expect(response.status).toBe(200);
    const feedback = (await response.json()) as {
      rating: number;
      rated_at: string;
    };
    expect(feedback.rating).toBe(rating);
    expect(Number.isNaN(Date.parse(feedback.rated_at))).toBe(false);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const csv = await (await admin("export.csv")).text();
    const [header, ...rows] = csv
      .trim()
      .split("\r\n")
      .map((s) =>
        s
          .replace(/^\uFEFF/, "")
          .slice(1, -1)
          .split('\",\"'),
      );
    const row = rows.find((r) => r[0] === receipt.submission_id)!;
    expect(row[header.indexOf("difficulty_rating")]).toBe(String(rating));
    expect(row[header.indexOf("difficulty_rated_at")]).toBe(feedback.rated_at);
    expect([
      row[header.indexOf("M_level")],
      row[header.indexOf("A_level")],
    ]).toEqual(["M2", "A2"]);
  }
});

it("難度回饋驗證範圍、完成憑據及同源，回饋失敗後可重試，重送與並行均維持單筆", async () => {
  const receipt = (await (
    await post({
      submission_id: crypto.randomUUID(),
      version_id: quiz.version_id,
      answers: answers(),
    })
  ).json()) as Receipt;
  const url = `${base}/api/submissions/${receipt.submission_id}/difficulty`;
  const body = {
    version_id: quiz.version_id,
    completed_at: receipt.completed_at,
    rating: 3,
  };
  const send = (value: unknown, extra: Record<string, string> = {}) =>
    mf.dispatchFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...extra },
      body: JSON.stringify(value),
    });
  for (const rating of [0, 6, 1.5, "3", null])
    expect((await send({ ...body, rating })).status).toBe(400);
  expect((await send({ ...body, email: "test@example.com" })).status).toBe(400);
  expect((await send({ rating: 3 })).status).toBe(400);
  expect((await send({ ...body, version_id: "dev-2027-v5" })).status).toBe(404);
  expect((await send({ ...body, completed_at: "wrong" })).status).toBe(404);
  expect((await send(body, { Origin: "https://another.example" })).status).toBe(
    403,
  );
  expect((await send(body, { "Content-Type": "text/plain" })).status).toBe(415);
  expect((await send({ ...body, padding: "x".repeat(40000) })).status).toBe(
    413,
  );
  expect(
    (
      await mf.dispatchFetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{",
      })
    ).status,
  ).toBe(400);
  expect(
    (
      await mf.dispatchFetch(
        `${base}/api/submissions/${crypto.randomUUID()}/difficulty`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      )
    ).status,
  ).toBe(404);
  const db = await mf.getD1Database("DB");
  await db.exec(
    `CREATE TRIGGER fail_feedback BEFORE INSERT ON difficulty_feedback WHEN NEW.submission_id='${receipt.submission_id}' BEGIN SELECT RAISE(ABORT,'test failure'); END;`,
  );
  expect((await send(body)).status).toBe(500);
  expect(
    await db
      .prepare(
        "SELECT COUNT(*) AS n FROM difficulty_feedback WHERE submission_id=?",
      )
      .bind(receipt.submission_id)
      .first("n"),
  ).toBe(0);
  await db.exec("DROP TRIGGER fail_feedback;");
  const results = await Promise.all([send(body), send({ ...body, rating: 5 })]);
  expect(results.map((r) => r.status)).toEqual([200, 200]);
  const saved = await results[0].json();
  expect(await results[1].json()).toEqual(saved);
  expect(await (await send(body)).json()).toEqual(saved);
  expect(
    await db
      .prepare(
        "SELECT COUNT(*) AS n FROM difficulty_feedback WHERE submission_id=?",
      )
      .bind(receipt.submission_id)
      .first("n"),
  ).toBe(1);
  expect((await mf.dispatchFetch(`${base}/api/admin/export.csv`)).status).toBe(
    401,
  );
});
