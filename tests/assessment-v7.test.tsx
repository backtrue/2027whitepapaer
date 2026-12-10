import { afterAll, beforeAll, expect, it, vi, afterEach } from "vitest";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { build } from "esbuild";
import { readFileSync, readdirSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { developmentQuizV7 as quiz } from "../fixtures/development-v7";
import { developmentQuizV6 as previous } from "../fixtures/development-v6";
import { publicQuiz, scoreQuiz, validateDefinition } from "../worker/engine";
import { submittedReview } from "../worker/review";
import { Result } from "../src/App";
import { Matrix } from "../src/components";
import { getResultRole } from "../src/roles";
import type { Answer, Receipt, Statistics } from "../shared/types";
import { adminTestEnv, adminTestHeaders } from "./auth-helpers";

const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8"));
const secret = "isolated-v7-test-session-secret-at-least-32-characters";
const answers = (m = 4, a = 4): Answer[] =>
  quiz.questions.map((q) => ({
    question_id: q.question_id,
    option_id:
      q.type === "background"
        ? q.options[0].option_id
        : q.type === "self_report"
          ? "unknown"
          : Number(q.level_tag[1]) <= (q.axis === "M" ? m : a)
            ? q.correct_option_id!
            : q.options.find(
                (o) =>
                  o.option_id !== q.correct_option_id &&
                  o.option_id !== "unknown",
              )!.option_id,
  }));
let mf: Miniflare;
const options = (script: string, version: string) =>
  convertV4MiniflareOptions({
    modules: true,
    script,
    compatibilityDate: config.compatibility_date,
    d1Databases: ["DB"],
    bindings: {
      ...config.vars,
      ACTIVE_QUIZ_VERSION: version,
      ...adminTestEnv(secret),
    },
  });
const post = (body: unknown, headers: Record<string, string> = {}) =>
  mf.dispatchFetch("http://localhost/api/submissions", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
const payload = (selected = answers()) => ({
  submission_id: crypto.randomUUID(),
  version_id: quiz.version_id,
  answers: selected,
});
beforeAll(async () => {
  const script = (
    await build({
      entryPoints: ["worker/index.ts"],
      bundle: true,
      write: false,
      format: "esm",
      platform: "browser",
    })
  ).outputFiles[0].text;
  mf = new Miniflare(options(script, previous.version_id));
  const db = await mf.getD1Database("DB");
  for (const file of readdirSync("migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.exec(
      readFileSync("migrations/" + file, "utf8")
        .split("\n")
        .filter((l) => l && !l.startsWith("--"))
        .join("\n"),
    );
  const oldPayload = { ...payload(), version_id: previous.version_id };
  const original = (await (await post(oldPayload)).json()) as Receipt;
  expect(original.result.position).toEqual({ M: "M2", A: "A2" });
  await mf.setOptions(options(script, quiz.version_id));
  expect(await (await post(oldPayload)).json()).toEqual(original);
});
afterAll(async () => {
  await mf?.dispose();
});
afterEach(() => vi.unstubAllGlobals());

it("沿用25題的文字、選項與正解，切換新版本且自評獨立", () => {
  expect(config.vars.ACTIVE_QUIZ_VERSION).toBe(quiz.version_id);
  expect(() => validateDefinition(quiz)).not.toThrow();
  expect(quiz.questions).toHaveLength(25);
  expect(quiz.questions.map(({ explanation: _, ...q }) => q)).toEqual(
    previous.questions,
  );
  expect(quiz.questions.filter((q) => q.type === "objective")).toHaveLength(20);
  expect(quiz.questions.filter((q) => q.type === "self_report")).toHaveLength(
    2,
  );
  expect(
    [...quiz.rules.M.levels, ...quiz.rules.A.levels].map((l) => {
      const c = l.conditions[0];
      return c.kind === "min_correct"
        ? [l.code, c.question_ids.length, c.count]
        : null;
    }),
  ).toEqual([
    ["M0", 3, 2],
    ["M1", 3, 2],
    ["M2", 4, 3],
    ["M3", 1, 1],
    ["M4", 1, 1],
    ["A1", 3, 2],
    ["A2", 3, 2],
    ["A3", 1, 1],
    ["A4", 1, 1],
  ]);
});
it("20題全對、自評不知道，達到M4/A4與對應角色，完整20格均可達成", () => {
  for (let m = 0; m <= 4; m++)
    for (let a = 1; a <= 4; a++) {
      const result = scoreQuiz(quiz, answers(m, a));
      expect(result.position).toEqual({ M: `M${m}`, A: `A${a}` });
      expect(getResultRole(result)?.code).toBe(`M${m}A${a}`);
      expect(renderToStaticMarkup(<Matrix result={result} />)).not.toContain(
        "須實證",
      );
    }
  const r = scoreQuiz(quiz, answers());
  expect([r.M.objective.total, r.A.objective.total]).toEqual([12, 8]);
  for (const q of quiz.questions.filter((q) => q.type === "self_report"))
    for (const o of q.options)
      expect(
        scoreQuiz(
          quiz,
          answers().map((a) =>
            a.question_id === q.question_id
              ? { ...a, option_id: o.option_id }
              : a,
          ),
        ).position,
      ).toEqual({ M: "M4", A: "A4" });
});
it("保留基礎容錯與前階限制，且自評不補足未知客觀題的作答證據", () => {
  for (const q of quiz.questions.filter(
    (q) => q.type === "objective" && Number(q.level_tag[1]) < 3,
  )) {
    const r = scoreQuiz(
      quiz,
      answers().map((a) =>
        a.question_id === q.question_id ? { ...a, option_id: "unknown" } : a,
      ),
    );
    expect(r.position).toEqual({ M: "M4", A: "A4" });
  }
  expect(
    scoreQuiz(
      quiz,
      answers().map((a) =>
        a.question_id === "M12" ? { ...a, option_id: "unknown" } : a,
      ),
    ).position,
  ).toEqual({ M: "M2", A: "A4" });
  const unknown = answers().map((a, i) =>
    quiz.questions[i].type === "background"
      ? a
      : {
          ...a,
          option_id:
            quiz.questions[i].type === "objective"
              ? "unknown"
              : quiz.questions[i].options[0].option_id,
        },
  );
  const r = scoreQuiz(quiz, unknown);
  expect([r.M.status, r.A.status, r.position]).toEqual([
    "undetermined",
    "undetermined",
    null,
  ]);
});
it("完整回顧包含正確、錯誤與不知道，全文及選項與原題一致", () => {
  const selected = answers().map((a) =>
    a.question_id === "M01"
      ? { ...a, option_id: "a" }
      : a.question_id === "A1"
        ? { ...a, option_id: "unknown" }
        : a,
  );
  const review = submittedReview(quiz, selected)!;
  expect(review).toHaveLength(20);
  expect(review.filter((q) => q.is_correct)).toHaveLength(18);
  for (const item of review) {
    const q = quiz.questions.find((q) => q.question_id === item.question_id)!;
    expect(item.prompt).toBe(q.prompt);
    expect(item.options).toEqual(
      q.options.map((o) => ({ option_id: o.option_id, text: o.text })),
    );
    expect(item.correct_option.option_id).toBe(q.correct_option_id);
    expect(item.selected_option.option_id).toBe(
      selected.find((a) => a.question_id === q.question_id)!.option_id,
    );
    expect(item.explanation.length).toBeGreaterThan(40);
  }
  expect(review.find((q) => q.question_id === "M09")!.explanation).toContain(
    "−2,000",
  );
  expect(review.find((q) => q.question_id === "M08")!.explanation).toContain(
    "15,000",
  );
  const html = renderToStaticMarkup(
    <Result
      receipt={{
        submission_id: crypto.randomUUID(),
        completed_at: new Date().toISOString(),
        result: scoreQuiz(quiz, selected),
        review,
      }}
      restart={() => {}}
    />,
  );
  expect(html.match(/class="answer-review-item"/g)).toHaveLength(20);
  expect(html).toContain("你的選擇");
  expect(html).toContain("正解");
  expect(html).toContain("選擇不知道");
  expect(html).not.toContain("線上可推定 6 格");
  expect(html).not.toContain("高階題供學習參考");
  for (const item of review) expect(html).toContain(item.explanation);
});
it("滿分結果明確顯示成就與M4/A4，回顧入口可直接抵達", () => {
  const selected = answers(),
    result = scoreQuiz(quiz, selected);
  const html = renderToStaticMarkup(
    <Result
      receipt={{
        submission_id: crypto.randomUUID(),
        completed_at: new Date().toISOString(),
        result,
        review: submittedReview(quiz, selected),
      }}
      restart={() => {}}
    />,
  );
  expect(html).toContain("20 題全答對！");
  expect(html).toContain('href="#answer-review"');
  expect(html).toContain("策略決策級");
  expect(html).toContain("部署維運級");
  expect(html).toContain(getResultRole(result)!.name);
});
it("公開題庫不回傳解析與正解；缺少解析的v7設定停止提供", async () => {
  const response = await mf.dispatchFetch("http://localhost/api/quiz");
  const body = await response.json();
  expect(body).toEqual(publicQuiz(quiz));
  expect(JSON.stringify(body)).not.toMatch(
    /correct_option|explanation|conditions/,
  );
  const bad = structuredClone(quiz);
  delete bad.questions[0].explanation;
  expect(() => validateDefinition(bad)).toThrow("解析");
});
it("保存成功及冪等重試才回傳20題解析，非法與跨來源提交維持限制", async () => {
  const p = payload();
  const r = await post(p);
  expect(r.status).toBe(201);
  const receipt = (await r.json()) as Receipt;
  expect(receipt.result.position).toEqual({ M: "M4", A: "A4" });
  expect(receipt.review).toEqual(submittedReview(quiz, p.answers));
  expect(await (await post(p)).json()).toEqual(receipt);
  expect((await post({ ...p, answers: p.answers.slice(1) })).status).toBe(400);
  expect(
    (
      await post({
        ...p,
        answers: p.answers.map((a, i) =>
          i ? a : { ...a, option_id: "unknown" },
        ),
      })
    ).status,
  ).toBe(409);
  expect(
    (await post(payload(), { Origin: "https://evil.example" })).status,
  ).toBe(403);
  const db = await mf.getD1Database("DB");
  const stored = await db
    .prepare("SELECT result_json FROM submission WHERE submission_id=?")
    .bind(p.submission_id)
    .first<{ result_json: string }>();
  expect(JSON.parse(stored!.result_json)).toEqual(receipt.result);
  expect(stored!.result_json).not.toContain("explanation");
});
it("保存後回應遺失再以原答卷並行重送，只留一份25題紀錄", async () => {
  const p = payload();
  const db = await mf.getD1Database("DB");
  const counts = async () => ({
    submissions: await db
      .prepare("SELECT COUNT(*) AS n FROM submission WHERE submission_id=?")
      .bind(p.submission_id)
      .first<number>("n"),
    answers: await db
      .prepare("SELECT COUNT(*) AS n FROM answer WHERE submission_id=?")
      .bind(p.submission_id)
      .first<number>("n"),
  });
  expect(await counts()).toEqual({ submissions: 0, answers: 0 });
  const savedResponse = await post(p);
  expect(savedResponse.status).toBe(201);
  await savedResponse.arrayBuffer();
  expect(await counts()).toEqual({ submissions: 1, answers: 25 });
  const retries = await Promise.all([post(p), post(p), post(p)]);
  expect(retries.map((r) => r.status)).toEqual([200, 200, 200]);
  const receipts = (await Promise.all(
    retries.map((r) => r.json()),
  )) as Receipt[];
  expect(receipts[1]).toEqual(receipts[0]);
  expect(receipts[2]).toEqual(receipts[0]);
  expect(receipts[0].result.position).toEqual({ M: "M4", A: "A4" });
  expect(await counts()).toEqual({ submissions: 1, answers: 25 });
});
it("後台與CSV依v7完整矩陣計算，歷版仍保留M2/A2", async () => {
  const headers = await adminTestHeaders(secret);
  const stats = (await (
    await mf.dispatchFetch(
      "http://localhost/api/admin/statistics?version=" + quiz.version_id,
      { headers },
    )
  ).json()) as Statistics;
  expect(Object.keys(stats.matrix)).toHaveLength(20);
  expect(stats.M.M4).toBe(stats.total);
  expect(stats.A.A4).toBe(stats.total);
  const csv = await (
    await mf.dispatchFetch(
      "http://localhost/api/admin/export.csv?version=" + quiz.version_id,
      { headers },
    )
  ).text();
  expect(csv).toContain('"M4"');
  expect(csv).toContain('"A4"');
  expect(csv).not.toContain("explanation");
  const old = (await (
    await mf.dispatchFetch(
      "http://localhost/api/admin/statistics?version=" + previous.version_id,
      { headers },
    )
  ).json()) as Statistics;
  expect(old.M.M2).toBe(1);
  expect(old.A.A2).toBe(1);
  expect(Object.keys(old.matrix)).toHaveLength(6);
});
