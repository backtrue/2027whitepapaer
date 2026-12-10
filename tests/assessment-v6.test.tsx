import { adminTestEnv, adminTestHeaders } from "./auth-helpers";
import { afterAll, beforeAll, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { developmentQuizV6 as quiz } from "../fixtures/development-v6";
import { developmentQuizV51 as old } from "../fixtures/development-v5-1";
import {
  publicQuiz,
  scoreQuiz,
  validateDefinition,
  validateInput,
} from "../worker/engine";
import { isAdvancedTopic } from "../shared/screening";
import { Quiz, Result } from "../src/App";
import type { Answer, Receipt, Statistics } from "../shared/types";

function answers(counts: Record<string, number> = {}): Answer[] {
  const seen: Record<string, number> = {};
  return quiz.questions.map((q) => {
    seen[q.level_tag] = (seen[q.level_tag] ?? 0) + 1;
    const correct = seen[q.level_tag] <= (counts[q.level_tag] ?? 4);
    return {
      question_id: q.question_id,
      option_id:
        q.type === "background"
          ? q.options[0].option_id
          : q.type === "self_report"
            ? "unknown"
            : correct
              ? q.correct_option_id!
              : q.options.find(
                  (o) =>
                    o.option_id !== q.correct_option_id &&
                    o.option_id !== "unknown",
                )!.option_id,
    };
  });
}
const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8"));
it("開始作答前呈現匿名測試資料、用途與保存方式", () => {
  const html = renderToStaticMarkup(
    <Quiz quiz={publicQuiz(quiz)} finish={() => {}} />,
  );
  expect(html).toContain("匿名測試資料告知");
  expect(html).toContain("職務、年資、產業、25 題作答與測驗結果");
  expect(html).toContain("姓名、Email、IP 與裝置指紋均在研究資料保存範圍之外");
  expect(html).toContain(
    "測試資料保存至管理者確認結束測試，之後由管理者決定刪除安排",
  );
  expect(html).toContain("網站託管與資料庫由 Cloudflare 提供");
});
const token = "isolated-stage-scoring-test-authorization-value";
let mf: Miniflare;
let oldPayload: {
  submission_id: string;
  version_id: string;
  answers: Answer[];
};
let oldReceipt: Receipt;
const post = (payload: unknown) =>
  mf.dispatchFetch("http://localhost/api/submissions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
const admin = async (path: string) =>
  mf.dispatchFetch("http://localhost/api/admin/" + path, {
    headers: await adminTestHeaders(token),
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
  const options = (version: string) =>
    convertV4MiniflareOptions({
      modules: true,
      script,
      compatibilityDate: config.compatibility_date,
      d1Databases: ["DB"],
      bindings: {
        ...config.vars,
        ACTIVE_QUIZ_VERSION: version,
        ...adminTestEnv(token),
      },
    });
  mf = new Miniflare(options(old.version_id));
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
  oldPayload = {
    submission_id: crypto.randomUUID(),
    version_id: old.version_id,
    answers: old.questions.map((q) => ({
      question_id: q.question_id,
      option_id:
        q.question_id === "M01"
          ? "a"
          : (q.correct_option_id ??
            (q.type === "self_report" ? "yes" : q.options[0].option_id)),
    })),
  };
  oldReceipt = (await (await post(oldPayload)).json()) as Receipt;
  await mf.setOptions(options(quiz.version_id));
});
afterAll(async () => {
  await mf?.dispose();
});

it("25 題為 12M、10A、3 背景，16 判級、6 高階參考及自評，門檻採核准條件", () => {
  expect(() => validateDefinition(quiz)).not.toThrow();
  expect(config.vars).toMatchObject({
    APP_ENV: "development",
    ACTIVE_QUIZ_VERSION: quiz.version_id,
  });
  expect([quiz.development, quiz.approved, quiz.status]).toEqual([
    true,
    false,
    "development",
  ]);
  expect(quiz.questions.map((q) => q.display_order)).toEqual(
    Array.from({ length: 25 }, (_, i) => i + 1),
  );
  expect(quiz.questions.filter((q) => q.axis === "M")).toHaveLength(12);
  expect(quiz.questions.filter((q) => q.axis === "A")).toHaveLength(10);
  expect(
    quiz.questions.filter((q) => isAdvancedTopic(q.level_tag)),
  ).toHaveLength(6);
  expect(quiz.questions.filter((q) => q.type === "self_report")).toHaveLength(
    2,
  );
  expect(
    [...quiz.rules.M.levels, ...quiz.rules.A.levels].map((l) => {
      const c = l.conditions[0];
      if (c.kind !== "min_correct") throw new Error("客觀題條件");
      return [l.code, c.question_ids.length, c.count];
    }),
  ).toEqual([
    ["M0", 3, 2],
    ["M1", 3, 2],
    ["M2", 4, 3],
    ["A1", 3, 2],
    ["A2", 3, 2],
  ]);
});
it("16 道判級題任一題失誤，其餘正確時仍推定 M2 × A2", () => {
  const full = answers();
  for (const q of quiz.questions.filter(
    (q) => q.type === "objective" && !isAdvancedTopic(q.level_tag),
  )) {
    const wrong = q.options.find(
      (o) => o.option_id !== q.correct_option_id && o.option_id !== "unknown",
    )!.option_id;
    const r = scoreQuiz(
      quiz,
      full.map((a) =>
        a.question_id === q.question_id ? { ...a, option_id: wrong } : a,
      ),
    );
    expect(r.position).toEqual({ M: "M2", A: "A2" });
    expect(
      r[q.axis as "M" | "A"].stages
        ?.find((s) => s.code === q.level_tag)
        ?.review.map((q) => q.question_id),
    ).toEqual([q.question_id]);
  }
});
it("1,280 種各階答對題數組合依兩軸獨立及前階條件判定", () => {
  let checked = 0;
  for (let m0 = 0; m0 <= 3; m0++)
    for (let m1 = 0; m1 <= 3; m1++)
      for (let m2 = 0; m2 <= 4; m2++)
        for (let a1 = 0; a1 <= 3; a1++)
          for (let a2 = 0; a2 <= 3; a2++) {
            const r = scoreQuiz(
              quiz,
              answers({ M0: m0, M1: m1, M2: m2, A1: a1, A2: a2 }),
            );
            expect(r.M.level).toBe(
              m0 < 2 ? null : m1 < 2 ? "M0" : m2 < 3 ? "M1" : "M2",
            );
            expect(r.A.level).toBe(a1 < 2 ? null : a2 < 2 ? "A1" : "A2");
            checked++;
          }
  expect(checked).toBe(1280);
});
it("高階與自評全選項僅改變參考資料，全略過判級題時兩軸未能判定", () => {
  for (const q of quiz.questions.filter((q) => isAdvancedTopic(q.level_tag))) {
    for (const o of q.options) {
      const r = scoreQuiz(
        quiz,
        answers().map((a) =>
          a.question_id === q.question_id
            ? { ...a, option_id: o.option_id }
            : a,
        ),
      );
      expect(r.position).toEqual({ M: "M2", A: "A2" });
      if (q.type === "self_report")
        expect(
          r.A.self_report.responses?.find(
            (x) => x.question_id === q.question_id,
          )?.answer,
        ).toBe(o.text);
    }
  }
  const onlyHigh = answers().map((a, i) =>
    quiz.questions[i].axis !== "background" &&
    !isAdvancedTopic(quiz.questions[i].level_tag)
      ? { ...a, option_id: "unknown" }
      : a,
  );
  const r = scoreQuiz(quiz, onlyHigh);
  expect([r.M.status, r.A.status, r.position]).toEqual([
    "undetermined",
    "undetermined",
    null,
  ]);
});
it("結果頁分開呈現各階表現、前階限制、回顧題目與自評實際選項", () => {
  const result = scoreQuiz(quiz, answers({ M0: 1 }));
  const html = renderToStaticMarkup(
    <Result
      receipt={{
        submission_id: crypto.randomUUID(),
        completed_at: new Date().toISOString(),
        result,
      }}
      restart={() => {}}
    />,
  );
  expect(html).toContain("判級情境題");
  expect(html).toContain("答對 1／3 題，通過條件為 2／3 題");
  expect(html).toContain("本階達標，前階待補強");
  expect(html).toContain("回顧 2 道待加強的情境");
  expect(html).toContain("你填寫的 AI 工作經驗");
  for (const response of result.A.self_report.responses!)
    expect(html).toContain(response.answer);
  expect(html).not.toContain("其中高階情境題");
});
it("缺題與跨階條件依新版題數及規則拒絕，歷史題本維持 23 題與原判級", () => {
  expect(() =>
    validateInput(
      {
        submission_id: crypto.randomUUID(),
        version_id: quiz.version_id,
        answers: answers().slice(0, 23),
      },
      quiz,
    ),
  ).toThrow("25 題");
  const bad = structuredClone(quiz);
  bad.rules.M.levels[0].conditions = [
    { kind: "min_correct", question_ids: ["M12"], count: 1 },
  ];
  expect(() => validateDefinition(bad)).toThrow();
  const r = scoreQuiz(old, oldPayload.answers);
  expect(r.M.status).toBe("below_minimum");
  expect(r.M.stages).toBeUndefined();
  expect(old.questions).toHaveLength(23);
});
it("實際 API、D1、後台分布、CSV、難度回饋與歷史重試對齊新版", async () => {
  const publicResponse = await mf.dispatchFetch("http://localhost/api/quiz");
  expect(await publicResponse.json()).toEqual(publicQuiz(quiz));
  expect(JSON.stringify(publicQuiz(quiz))).not.toMatch(
    /correct_option_id|minimum_evidence|conditions/,
  );
  const payload = {
    submission_id: crypto.randomUUID(),
    version_id: quiz.version_id,
    answers: answers({ M0: 2, M1: 2, M2: 3, A1: 2, A2: 2 }),
  };
  const response = await post(payload);
  expect(response.status).toBe(201);
  const receipt = (await response.json()) as Receipt;
  expect(receipt.result.position).toEqual({ M: "M2", A: "A2" });
  expect(receipt.result.M.objective).toEqual({ correct: 7, total: 10 });
  expect(receipt.result.A.objective).toEqual({ correct: 4, total: 6 });
  expect(receipt.result.A.self_report.responses).toHaveLength(2);
  const html = renderToStaticMarkup(
    <Result receipt={receipt} restart={() => {}} />,
  );
  expect(html).toContain("M2 整合企劃級");
  expect(html).toContain("A2 方法設計級");
  expect(html).toContain("M0 基礎執行級");
  expect(html).toContain("M1 成效投放級");
  expect(html).toContain("A1 任務應用級");
  expect(html).not.toMatch(/初步推定|初步判定|初步測驗/);
  expect(await (await post(payload)).json()).toEqual(receipt);
  const db = await mf.getD1Database("DB");
  expect(
    await db
      .prepare("SELECT COUNT(*) AS n FROM answer WHERE submission_id=?")
      .bind(payload.submission_id)
      .first("n"),
  ).toBe(25);
  const stat = (await (await admin("statistics")).json()) as Statistics;
  expect([stat.total, stat.located, stat.matrix["M2:A2"]]).toEqual([1, 1, 1]);
  expect(stat.questions).toHaveLength(22);
  expect(
    stat.questions
      .find((q) => q.question_id === "A6")
      ?.options.find((o) => o.option_id === "unknown")?.count,
  ).toBe(1);
  const feedback = await mf.dispatchFetch(
    `http://localhost/api/submissions/${receipt.submission_id}/difficulty`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        version_id: quiz.version_id,
        completed_at: receipt.completed_at,
        rating: 4,
      }),
    },
  );
  expect(feedback.status).toBe(200);
  const csv = await (await admin("export.csv")).text();
  const [header, row] = csv
    .trim()
    .split("\r\n")
    .map((s) =>
      s
        .replace(/^\uFEFF/, "")
        .slice(1, -1)
        .split('\",\"'),
    );
  for (const [key, value] of Object.entries({
    M_level: "M2",
    A_level: "A2",
    rules_version: quiz.rules_version,
    difficulty_rating: "4",
    answer_A6: "unknown",
    answer_A9: "c",
  }))
    expect(row[header.indexOf(key)]).toBe(value);
  expect(header.filter((s) => s.startsWith("answer_"))).toHaveLength(25);
  expect(await (await post(oldPayload)).json()).toEqual(oldReceipt);
  const oldStats = (await (
    await admin("statistics?version=" + old.version_id)
  ).json()) as Statistics;
  expect(oldStats.total).toBe(1);
  expect(oldStats.M.below_minimum).toBe(1);
});
