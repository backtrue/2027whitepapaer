import { describe, expect, it } from "vitest";
import { developmentQuiz } from "../fixtures/development";
import {
  publicQuiz,
  scoreQuiz,
  validateDefinition,
  validateInput,
} from "../worker/engine";
import { answersAt, setAnswer } from "./helpers";
import {
  calculateStatistics,
  exportCsv,
  type RawRecord,
} from "../worker/statistics";

describe("版本化評分引擎", () => {
  it("測試題庫符合 12M + 8A + 3 背景題", () =>
    expect(() => validateDefinition(developmentQuiz)).not.toThrow());
  it.each([0, 1, 2, 3, 4])("M%s 逐級判定", (m) =>
    expect(scoreQuiz(developmentQuiz, answersAt(m)).M.level).toBe(`M${m}`),
  );
  it.each([1, 2, 3, 4])("A%s 逐級判定", (a) =>
    expect(scoreQuiz(developmentQuiz, answersAt(4, a)).A.level).toBe(`A${a}`),
  );
  it.each([
    [0, 4],
    [4, 1],
    [2, 3],
  ])("雙軸獨立 M%s A%s", (m, a) => {
    const r = scoreQuiz(developmentQuiz, answersAt(m, a));
    expect(r.M.level).toBe(`M${m}`);
    expect(r.A.level).toBe(`A${a}`);
    expect(r.position).toEqual({ M: `M${m}`, A: `A${a}` });
  });
  it("M 高級題正確，起點缺口維持未達", () => {
    const r = scoreQuiz(developmentQuiz, setAnswer(answersAt(), "M01", "b"));
    expect(r.M.status).toBe("below_minimum");
    expect(r.M.level).toBeNull();
    expect(r.A.level).toBe("A4");
    expect(r.position).toBeNull();
  });
  it("A 高級題與經驗皆符合，前級缺口維持 A1", () => {
    const r = scoreQuiz(developmentQuiz, setAnswer(answersAt(), "A3", "b"));
    expect(r.A.level).toBe("A1");
  });
  it("經驗自評可提供前級條件，客觀題缺口仍維持未達", () => {
    const r = scoreQuiz(developmentQuiz, setAnswer(answersAt(), "A1", "b"));
    expect(r.A.status).toBe("below_minimum");
    expect(r.A.self_report.total).toBe(4);
  });
  it("不知道有效且兩軸可呈現未能判定", () => {
    const answers = answersAt().map((a) =>
      ["role", "experience", "industry"].includes(a.question_id)
        ? a
        : { ...a, option_id: "unknown" },
    );
    const r = scoreQuiz(developmentQuiz, answers);
    expect(r.M.status).toBe("undetermined");
    expect(r.A.status).toBe("undetermined");
    expect(r.position).toBeNull();
    expect(() =>
      validateInput(
        {
          submission_id: crypto.randomUUID(),
          version_id: developmentQuiz.version_id,
          answers,
        },
        developmentQuiz,
      ),
    ).not.toThrow();
  });
  it("無相關經驗有效且 A 軸另列未達", () => {
    const r = scoreQuiz(developmentQuiz, answersAt(4, 0));
    expect(r.A.status).toBe("below_minimum");
    expect(r.position).toBeNull();
  });
  it("公開題庫以明確欄位輸出，隱藏正解、證據與門檻", () => {
    const text = JSON.stringify(publicQuiz(developmentQuiz));
    for (const key of [
      "correct_option_id",
      "minimum_evidence",
      "conditions",
      "count",
      "evidence",
      "rules",
    ])
      expect(text).not.toContain(`"${key}":`);
  });
  it("拒絕缺漏、重複、未知題目與選項、額外個資欄位", () => {
    const input = {
      submission_id: crypto.randomUUID(),
      version_id: developmentQuiz.version_id,
      answers: answersAt(),
    };
    const bad = [
      { ...input, answers: input.answers.slice(1) },
      { ...input, answers: [...input.answers.slice(1), input.answers[1]] },
      { ...input, answers: setAnswer(input.answers, "M01", "invalid") },
      {
        ...input,
        answers: [
          { question_id: "other", option_id: "a" },
          ...input.answers.slice(1),
        ],
      },
      { ...input, email: "example@example.com" },
      {
        ...input,
        answers: [
          { ...input.answers[0], email: "example@example.com" },
          ...input.answers.slice(1),
        ],
      },
    ];
    bad.forEach((v) =>
      expect(() => validateInput(v, developmentQuiz)).toThrow(),
    );
  });
  it("錯誤規則與跨軸參照在載入時被拒絕", () => {
    const q = structuredClone(developmentQuiz);
    q.rules.M.levels[0].conditions = [
      { kind: "min_correct", question_ids: ["A1"], count: 1 },
    ];
    expect(() => validateDefinition(q)).toThrow();
  });
});

describe("統計與匯出重算", () => {
  const record = (m: number, a: number): RawRecord => ({
    submission: {
      submission_id: crypto.randomUUID(),
      version_id: developmentQuiz.version_id,
      completed_at: "2026-12-06T00:00:00Z",
      payload_hash: "",
      role: "role_1",
      experience: "experience_1",
      industry: "industry_1",
      result_json: "{}",
    },
    answers: answersAt(m, a),
  });
  it("分母、20 格、矩陣外、背景與客觀／自評分布與原始答案一致", () => {
    const stats = calculateStatistics(developmentQuiz, [
      record(4, 4),
      record(0, 1),
      record(-1, 0),
    ]);
    expect(stats.total).toBe(3);
    expect(stats.located).toBe(2);
    expect(stats.unpositioned).toBe(1);
    expect(Object.keys(stats.matrix)).toHaveLength(20);
    expect(Object.values(stats.matrix).reduce((a, b) => a + b)).toBe(2);
    expect(stats.matrix["M4:A4"]).toBe(1);
    expect(stats.matrix["M0:A1"]).toBe(1);
    expect(stats.M.below_minimum).toBe(1);
    expect(stats.background.role[0].count).toBe(3);
    expect(stats.background.role[0].located).toBe(2);
    expect(
      stats.questions.find((q) => q.question_id === "M01")?.correct_rate,
    ).toBe(2 / 3);
    expect(
      stats.questions.find((q) => q.question_id === "A2")?.correct_rate,
    ).toBeNull();
    expect(
      stats.questions
        .find((q) => q.question_id === "A2")
        ?.options.find((o) => o.option_id === "yes")?.count,
    ).toBe(2);
    expect(
      stats.role_by_experience.find(
        (c) =>
          c.role === "行銷執行（測試）" && c.experience === "未滿 1 年（測試）",
      )?.count,
    ).toBe(3);
  });
  it("零筆樣本的答對率顯示尚待資料", () => {
    const stats = calculateStatistics(developmentQuiz, []);
    expect(stats.total).toBe(0);
    expect(stats.questions[0].correct_rate).toBeNull();
  });
  it("CSV 包含匿名原始答案與版本，處理公式與引號", () => {
    const row = record(2, 2);
    row.submission.role = '=1+1,"demo"';
    const csv = exportCsv(developmentQuiz, [row]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"dev-rules-v1"');
    expect(csv).toContain('"\'=1+1,""demo"""');
    expect(csv).toContain('"M2"');
    const columns = csv.split("\r\n")[0].split(",");
    expect(new Set(columns).size).toBe(columns.length);
    expect(csv).toContain('"answer_role"');
    expect(csv).toContain('"answer_M01"');
    for (const key of ["payload_hash", "email", "ip_address", "fingerprint"])
      expect(csv).not.toContain(key);
  });
});
