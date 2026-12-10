import { adminTestEnv, adminTestHeaders } from "./auth-helpers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { developmentQuizV3 as previous } from "../fixtures/development-v3";
import { developmentQuizV4 as quiz } from "../fixtures/development-v4";
import { QuestionPrompt } from "../src/QuestionPrompt";
import { publicQuiz, scoreQuiz, validateDefinition } from "../worker/engine";
import type { Answer, PublicQuiz, Receipt, Statistics } from "../shared/types";

const answers = (m = 4, a = 4): Answer[] =>
  quiz.questions.map((q) => {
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

describe("v4 題目釐清與既有判定", () => {
  it("23 題維持原資料語意、正解與規則，題幹各自包含情境及問句", () => {
    expect(() => validateDefinition(quiz)).not.toThrow();
    expect(quiz.rules).toEqual(previous.rules);
    expect(quiz.rules_version).toBe(previous.rules_version);
    expect([quiz.development, quiz.approved, quiz.status]).toEqual([
      true,
      false,
      "development",
    ]);
    expect(quiz.questions).toHaveLength(23);
    for (const axis of ["M", "A", "background"])
      expect(quiz.questions.filter((q) => q.axis === axis)).toHaveLength(
        axis === "M" ? 12 : axis === "A" ? 8 : 3,
      );
    for (const q of quiz.questions) {
      const old = previous.questions.find(
        (item) => item.question_id === q.question_id,
      )!;
      const { prompt: _newPrompt, options: newOptions, ...newMetadata } = q;
      const { prompt: _oldPrompt, options: oldOptions, ...oldMetadata } = old;
      expect(newMetadata).toEqual(oldMetadata);
      expect(newOptions.map(({ text: _text, ...rest }) => rest)).toEqual(
        oldOptions.map(({ text: _text, ...rest }) => rest),
      );
      expect(q.prompt).not.toBe(old.prompt);
      const parts = q.prompt.split("\n\n");
      expect(parts.length).toBeGreaterThanOrEqual(2);
      expect(parts.at(-1)).toContain("？");
    }
  });
  it("正解於 A–D 各 4 題，客觀題與經驗自評的有效選項保持", () => {
    const objective = quiz.questions.filter((q) => q.type === "objective");
    expect(objective).toHaveLength(16);
    expect(
      ["a", "b", "c", "d"].map(
        (id) => objective.filter((q) => q.correct_option_id === id).length,
      ),
    ).toEqual([4, 4, 4, 4]);
    for (const q of objective)
      expect(q.options.map((o) => o.option_id)).toEqual([
        "a",
        "b",
        "c",
        "d",
        "unknown",
      ]);
    for (const q of quiz.questions.filter((q) => q.type === "self_report"))
      expect(q.options.map((o) => o.option_id)).toEqual([
        "yes",
        "partial",
        "no_experience",
        "unknown",
      ]);
  });
  it.each([0, 1, 2, 3, 4].flatMap((m) => [1, 2, 3, 4].map((a) => [m, a])))(
    "M%s / A%s 的結果及累積條件與 v3 相同",
    (m, a) => {
      const selected = answers(m, a),
        result = scoreQuiz(quiz, selected),
        old = scoreQuiz(previous, selected);
      expect(result.M).toEqual(old.M);
      expect(result.A).toEqual(old.A);
      expect(result.position).toEqual({ M: `M${m}`, A: `A${a}` });
    },
  );
  it.each([0, 1, 2, 3])("固定選第 %i 個位置的兩軸狀態保持", (index) => {
    const selected = quiz.questions.map((q) => ({
      question_id: q.question_id,
      option_id: q.options[index].option_id,
    }));
    const result = scoreQuiz(quiz, selected);
    expect(result.M).toEqual(scoreQuiz(previous, selected).M);
    expect(result.A).toEqual(scoreQuiz(previous, selected).A);
    expect(result.position).toBeNull();
  });
  it("23 題在頁面分開顯示情境、條件與最後問句", () => {
    for (const q of quiz.questions) {
      const html = renderToStaticMarkup(<QuestionPrompt prompt={q.prompt} />);
      expect(html).toContain('class="question-context" id="question-context"');
      expect(html).toContain(
        'tabindex="-1" aria-describedby="question-context"',
      );
      expect(html).toContain(q.prompt.split("\n\n").at(-1));
      expect(html).not.toContain("【測試題】");
      expect(html).not.toContain("【測試選項】");
    }
  });
  it("原單段題目維持原標題與鍵盤焦點", () => {
    expect(
      renderToStaticMarkup(
        <QuestionPrompt prompt="【測試題】原本的單段問題？" />,
      ),
    ).toBe('<h1 tabindex="-1">原本的單段問題？</h1>');
  });
});

describe("v4 實際設定、migration 與資料流程", () => {
  let mf: Miniflare,
    oldReceipt: Receipt,
    oldQuestions: unknown,
    db: D1Database,
    script: string;
  const config = {
    vars: { APP_ENV: "development", ACTIVE_QUIZ_VERSION: quiz.version_id },
  };
  const token = "isolated-v4-test-admin-token-at-least-32-chars";
  const options = (vars: Record<string, string>) =>
    convertV4MiniflareOptions({
      modules: true,
      script,
      compatibilityDate: "2026-12-06",
      d1Databases: ["DB"],
      bindings: { ...vars, ...adminTestEnv(token) },
    });
  const oldInput = {
    submission_id: crypto.randomUUID(),
    version_id: previous.version_id,
    answers: answers(),
  };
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
      options({ ...config.vars, ACTIVE_QUIZ_VERSION: previous.version_id }),
    );
    db = (await mf.getD1Database("DB")) as unknown as D1Database;
    const migrate = async (path: string) =>
      db.exec(
        readFileSync(path, "utf8")
          .split("\n")
          .filter((line) => line && !line.startsWith("--"))
          .join("\n"),
      );
    for (const path of [
      "migrations/0001_schema.sql",
      "migrations/0002_development_fixtures.sql",
      "migrations/0003_development_scenarios.sql",
    ])
      await migrate(path);
    const response = await post(oldInput);
    expect(response.status).toBe(201);
    oldReceipt = (await response.json()) as Receipt;
    oldQuestions = await db
      .prepare(
        "SELECT * FROM question WHERE version_id=? ORDER BY display_order",
      )
      .bind(previous.version_id)
      .all();
    await migrate("migrations/0004_development_question_clarity.sql");
    await migrate("migrations/0007_difficulty_feedback.sql");
    await mf.setOptions(options(config.vars));
    db = (await mf.getD1Database("DB")) as unknown as D1Database;
  });
  afterAll(async () => {
    await mf?.dispose();
  });
  it("實際活動版本回傳完整段落，公開 API 維持允許欄位", async () => {
    expect(config.vars.ACTIVE_QUIZ_VERSION).toBe(quiz.version_id);
    const response = await mf.dispatchFetch("http://localhost/api/quiz");
    expect(response.status).toBe(200);
    const value = (await response.json()) as PublicQuiz;
    expect(value).toEqual(publicQuiz(quiz));
    expect(value.questions[0].prompt).toContain("\n\n");
    expect(value.questions[0].prompt).toContain("\n•");
    for (const key of [
      "correct_option_id",
      "conditions",
      "minimum_evidence",
      "evidence",
    ])
      expect(JSON.stringify(value)).not.toContain(`"${key}":`);
  });
  it("新增版本後 v3 題目、舊結果及重試維持", async () => {
    const currentQuestions = await db
      .prepare(
        "SELECT * FROM question WHERE version_id=? ORDER BY display_order",
      )
      .bind(previous.version_id)
      .all();
    expect(currentQuestions.results).toEqual(
      (oldQuestions as { results: unknown }).results,
    );
    const retry = await post(oldInput);
    expect(retry.status).toBe(200);
    expect(await retry.json()).toEqual(oldReceipt);
    expect((await stats(previous.version_id)).total).toBe(1);
    expect(
      (await post({ ...oldInput, submission_id: crypto.randomUUID() })).status,
    ).toBe(409);
  });
  it("新版全答對提交取得 M4/A4，重試只保存一次", async () => {
    const input = {
      submission_id: crypto.randomUUID(),
      version_id: quiz.version_id,
      answers: answers(),
    };
    const response = await post(input);
    expect(response.status).toBe(201);
    const receipt = (await response.json()) as Receipt;
    expect(receipt.result.position).toEqual({ M: "M4", A: "A4" });
    expect(receipt.result.rules_version).toBe(previous.rules_version);
    const retry = await post(input);
    expect(retry.status).toBe(200);
    expect(await retry.json()).toEqual(receipt);
  });
  it("全部選 A 與不知道的伺服器結果保留矩陣外狀態", async () => {
    for (const unknown of [false, true]) {
      const selected = quiz.questions.map((q) => ({
        question_id: q.question_id,
        option_id:
          unknown && q.axis !== "background"
            ? "unknown"
            : q.options[0].option_id,
      }));
      const response = await post({
        submission_id: crypto.randomUUID(),
        version_id: quiz.version_id,
        answers: selected,
      });
      expect(response.status).toBe(201);
      const { result } = (await response.json()) as Receipt;
      expect(result.position).toBeNull();
      expect(result.M.status).toBe(unknown ? "undetermined" : "below_minimum");
      expect(result.A.status).toBe(unknown ? "undetermined" : "below_minimum");
      if (!unknown) {
        expect(result.M.objective.correct).toBe(3);
        expect(result.A.objective.correct).toBe(1);
      }
    }
  });
  it("新版統計與 CSV 各自保存版本及原始作答", async () => {
    const current = await stats(quiz.version_id);
    expect([current.total, current.located, current.unpositioned]).toEqual([
      3, 1, 2,
    ]);
    expect(current.matrix["M4:A4"]).toBe(1);
    expect((await stats(previous.version_id)).total).toBe(1);
    const response = await mf.dispatchFetch(
      `http://localhost/api/admin/export.csv?version=${quiz.version_id}`,
      { headers: await adminTestHeaders(token) },
    );
    expect(response.status).toBe(200);
    const csv = await response.text();
    expect(csv).toContain(quiz.version_id);
    expect(csv).toContain(previous.rules_version);
    expect(csv).toContain("answer_M01");
    expect(csv).not.toContain(previous.version_id);
  });
  it("新版開發資料維持正式環境隔離", async () => {
    await mf.setOptions(options({ ...config.vars, APP_ENV: "production" }));
    expect((await mf.dispatchFetch("http://localhost/api/quiz")).status).toBe(
      503,
    );
    expect(
      (
        await post({
          submission_id: crypto.randomUUID(),
          version_id: quiz.version_id,
          answers: answers(),
        })
      ).status,
    ).toBe(409);
  });
});
