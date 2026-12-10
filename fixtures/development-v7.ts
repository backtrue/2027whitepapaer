import { developmentQuizV6 } from "./development-v6";
import explanations from "./explanations-v7.json";
import type { QuizDefinition, LevelRule } from "../worker/model";

const questions = developmentQuizV6.questions.map((q) => ({
  ...structuredClone(q),
  ...(q.type === "objective" && {
    explanation: explanations[q.question_id as keyof typeof explanations],
  }),
}));
function levels(axis: "M" | "A", stages: [string, number][]): LevelRule[] {
  return stages.map(([code, count]) => ({
    code,
    label: code + " 測驗定位",
    description:
      axis === "M"
        ? "你的作答展現這個階段的行銷情境判斷，看看角色擅長的任務與成長方向"
        : "你的作答展現這個階段的 AI 工作判斷，看看角色適合發揮的協作方式",
    next: "從逐題解析找出值得帶回工作的做法，也可以對照角色技能探索下一步",
    conditions: [
      {
        kind: "min_correct",
        count,
        question_ids: questions
          .filter(
            (q) =>
              q.axis === axis && q.type === "objective" && q.level_tag === code,
          )
          .map((q) => q.question_id),
      },
    ],
  }));
}
export const developmentQuizV7: QuizDefinition = {
  ...developmentQuizV6,
  version_id: "dev-2027-v7",
  rules_version: "dev-rules-v7",
  created_at: "2026-12-10T00:00:00+08:00",
  notice:
    "開發測試版。25 題探索 M0～M4、A1～A4 的行銷戰力角色，交卷後可閱讀全部 20 道情境題的正解與解析，經驗自評另外呈現",
  questions,
  rules: {
    M: {
      minimum_evidence: 1,
      levels: levels("M", [
        ["M0", 2],
        ["M1", 2],
        ["M2", 3],
        ["M3", 1],
        ["M4", 1],
      ]),
    },
    A: {
      minimum_evidence: 1,
      levels: levels("A", [
        ["A1", 2],
        ["A2", 2],
        ["A3", 1],
        ["A4", 1],
      ]),
    },
  },
};
