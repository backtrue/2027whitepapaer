import { adminTestEnv, adminTestHeaders } from "./auth-helpers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { developmentQuizV3 as quiz } from "../fixtures/development-v3";
import { developmentQuiz } from "../fixtures/development";
import {
  publicQuiz,
  scoreQuiz,
  validateDefinition,
  validateInput,
} from "../worker/engine";
import { answersAt } from "./helpers";
import type { Answer, PublicQuiz, Receipt, Statistics } from "../shared/types";

function atLevel(m = 4, a = 4): Answer[] {
  return quiz.questions.map((q) => {
    const pass = Number(q.level_tag.slice(1)) <= (q.axis === "M" ? m : a);
    return {
      question_id: q.question_id,
      option_id:
        q.type === "objective"
          ? pass
            ? q.correct_option_id!
            : q.options.find(
                (o) =>
                  o.option_id !== q.correct_option_id &&
                  o.option_id !== "unknown",
              )!.option_id
          : q.type === "self_report"
            ? pass
              ? "yes"
              : "no_experience"
            : q.options[0].option_id,
    };
  });
}
function fixedPosition(index: number): Answer[] {
  return quiz.questions.map((q) => ({
    question_id: q.question_id,
    option_id: q.options[Math.min(index, q.options.length - 1)].option_id,
  }));
}

describe("v3 情境題與選項偏誤回歸", () => {
  it("沿用測試分級條件，23 題與開發標記符合規格", () => {
    expect(() => validateDefinition(quiz)).not.toThrow();
    expect(quiz.rules).toEqual(developmentQuiz.rules);
    expect(quiz.development).toBe(true);
    expect(quiz.approved).toBe(false);
    expect(quiz.status).toBe("development");
  });
  it("16 道客觀題的正解在 A～D 各 4 題，每題提供四個實質選項與不知道", () => {
    const objective = quiz.questions.filter((q) => q.type === "objective");
    expect(objective).toHaveLength(16);
    expect(
      [0, 1, 2, 3].map(
        (index) =>
          objective.filter(
            (q) => q.options[index].option_id === q.correct_option_id,
          ).length,
      ),
    ).toEqual([4, 4, 4, 4]);
    objective.forEach((q) => {
      expect(q.options).toHaveLength(5);
      expect(q.options.at(-1)?.option_id).toBe("unknown");
    });
  });
  it.each([0, 1, 2, 3])("固定選位置 %i 時兩軸都需補足起點條件", (position) => {
    const result = scoreQuiz(quiz, fixedPosition(position));
    expect(result.M.status).toBe("below_minimum");
    expect(result.A.status).toBe("below_minimum");
    expect(result.position).toBeNull();
  });
  it("全部選 A 的客觀表現為 M 3/12、A 1/4，兩軸另列於矩陣之外", () => {
    const result = scoreQuiz(quiz, fixedPosition(0));
    expect(result.M.objective).toEqual({ correct: 3, total: 12 });
    expect(result.A.objective).toEqual({ correct: 1, total: 4 });
    expect(result.M.level).toBeNull();
    expect(result.A.level).toBeNull();
  });
  it.each([0, 1, 2, 3, 4])("v3 M%s 依情境正解及既有條件判定", (m) =>
    expect(scoreQuiz(quiz, atLevel(m)).M.level).toBe(`M${m}`),
  );
  it.each([1, 2, 3, 4])("v3 A%s 依情境正解與經驗自評判定", (a) =>
    expect(scoreQuiz(quiz, atLevel(4, a)).A.level).toBe(`A${a}`),
  );
  it("全答對且經驗符合時可到達既有測試頂級", () => {
    expect(scoreQuiz(quiz, atLevel()).position).toEqual({ M: "M4", A: "A4" });
  });
  it("新版本的部分參與及無經驗都是有效答案，依自評條件另列判定", () => {
    for (const selected of ["partial", "no_experience"]) {
      const answers = atLevel().map((answer) =>
        quiz.questions.find((q) => q.question_id === answer.question_id)
          ?.type === "self_report"
          ? { ...answer, option_id: selected }
          : answer,
      );
      expect(() =>
        validateInput(
          {
            submission_id: crypto.randomUUID(),
            version_id: quiz.version_id,
            answers,
          },
          quiz,
        ),
      ).not.toThrow();
      expect(scoreQuiz(quiz, answers).A.status).toBe("below_minimum");
    }
  });
  it("不知道與未能判定路徑保留", () => {
    const answers = atLevel().map((answer) =>
      quiz.questions.find((q) => q.question_id === answer.question_id)?.axis ===
      "background"
        ? answer
        : { ...answer, option_id: "unknown" },
    );
    const result = scoreQuiz(quiz, answers);
    expect(result.M.status).toBe("undetermined");
    expect(result.A.status).toBe("undetermined");
    expect(result.position).toBeNull();
  });
  it("公開 v3 題庫僅回傳作答欄位", () => {
    const text = JSON.stringify(publicQuiz(quiz));
    for (const key of [
      "correct_option_id",
      "conditions",
      "minimum_evidence",
      "evidence",
    ])
      expect(text).not.toContain(`"${key}":`);
  });
});

describe("v3 migration 與實際環境設定", () => {
  let mf: Miniflare,
    oldReceipt: Receipt,
    oldInput: { submission_id: string; version_id: string; answers: Answer[] },
    script: string;
  const config = {
    vars: { APP_ENV: "development", ACTIVE_QUIZ_VERSION: quiz.version_id },
  };
  const token = "isolated-v3-test-admin-token-at-least-32-chars";
  const options = (vars: Record<string, string>) =>
    convertV4MiniflareOptions({
      modules: true,
      script,
      compatibilityDate: "2026-12-06",
      d1Databases: ["DB"],
      bindings: { ...vars, ...adminTestEnv(token) },
    });
  const post = (body: unknown) =>
    mf.dispatchFetch("http://localhost/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  const stats = async (version: string) =>
    (await (
      await mf.dispatchFetch(
        `http://localhost/api/admin/statistics?version=${version}`,
        { headers: await adminTestHeaders(token) },
      )
    ).json()) as Statistics;
  beforeAll(async () => {
    script = (
      await build({
        entryPoints: ["worker/index.ts"],
        bundle: true,
        write: false,
        format: "esm",
        platform: "browser",
      })
    ).outputFiles[0].text;
    mf = new Miniflare(
      options({ APP_ENV: "development", ACTIVE_QUIZ_VERSION: "dev-2027-v1" }),
    );
    const db = await mf.getD1Database("DB");
    const migrate = async (file: string) =>
      db.exec(
        readFileSync(file, "utf8")
          .split("\n")
          .filter((line) => line && !line.startsWith("--"))
          .join("\n"),
      );
    await migrate("migrations/0001_schema.sql");
    await migrate("migrations/0002_development_fixtures.sql");
    await migrate("migrations/0007_difficulty_feedback.sql");
    oldInput = {
      submission_id: crypto.randomUUID(),
      version_id: "dev-2027-v1",
      answers: answersAt(),
    };
    const response = await post(oldInput);
    expect(response.status).toBe(201);
    oldReceipt = (await response.json()) as Receipt;
    await migrate("migrations/0003_development_scenarios.sql");
    await mf.setOptions(options(config.vars));
  });
  afterAll(async () => {
    await mf?.dispose();
  });
  it("指定 v3 的歷史開發設定可讀取 v3 題庫", async () => {
    expect(config.vars.ACTIVE_QUIZ_VERSION).toBe(quiz.version_id);
    const response = await mf.dispatchFetch("http://localhost/api/quiz");
    expect(response.status).toBe(200);
    const published = (await response.json()) as PublicQuiz;
    expect(published).toEqual(publicQuiz(quiz));
    expect(published.questions[0].options).toHaveLength(5);
  });
  it("套用新 migration 後，舊紀錄及相同識別碼重試維持原結果", async () => {
    expect(oldReceipt.result.position).toEqual({ M: "M4", A: "A4" });
    const retry = await post(oldInput);
    expect(retry.status).toBe(200);
    expect(await retry.json()).toEqual(oldReceipt);
    const oldStats = await stats("dev-2027-v1");
    expect(oldStats.total).toBe(1);
    expect(oldStats.matrix["M4:A4"]).toBe(1);
    expect(
      (await post({ ...oldInput, submission_id: crypto.randomUUID() })).status,
    ).toBe(409);
  });
  it("v3 全部選 A 的伺服器結果與逐題答對數一致", async () => {
    const response = await post({
      submission_id: crypto.randomUUID(),
      version_id: quiz.version_id,
      answers: fixedPosition(0),
    });
    expect(response.status).toBe(201);
    const receipt = (await response.json()) as Receipt;
    expect(receipt.result.M.objective.correct).toBe(3);
    expect(receipt.result.A.objective.correct).toBe(1);
    expect(receipt.result.position).toBeNull();
  });
  it("v3 全答對與經驗符合後，統計與舊版本各自累積", async () => {
    const response = await post({
      submission_id: crypto.randomUUID(),
      version_id: quiz.version_id,
      answers: atLevel(),
    });
    expect(response.status).toBe(201);
    expect(((await response.json()) as Receipt).result.position).toEqual({
      M: "M4",
      A: "A4",
    });
    const current = await stats(quiz.version_id);
    expect(current.total).toBe(2);
    expect(current.located).toBe(1);
    expect(current.unpositioned).toBe(1);
    expect((await stats("dev-2027-v1")).total).toBe(1);
  });
  it("v3 開發資料保持正式環境的發布隔離", async () => {
    await mf.setOptions(options({ ...config.vars, APP_ENV: "production" }));
    expect((await mf.dispatchFetch("http://localhost/api/quiz")).status).toBe(
      503,
    );
    expect(
      (
        await post({
          submission_id: crypto.randomUUID(),
          version_id: quiz.version_id,
          answers: atLevel(),
        })
      ).status,
    ).toBe(409);
  });
});
