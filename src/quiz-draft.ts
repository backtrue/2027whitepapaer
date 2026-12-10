import type { PublicQuiz } from "../shared/types";

export const DRAFT_KEY = "marketing-quiz-draft";
export type QuizDraft = {
  version_id: string;
  submission_id: string;
  selected: Record<string, string>;
  index: number;
};
export function parseQuizDraft(
  value: unknown,
  quiz: PublicQuiz,
): QuizDraft | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const d = value as Partial<QuizDraft>;
  if (
    d.version_id !== quiz.version_id ||
    typeof d.submission_id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      d.submission_id,
    ) ||
    !Number.isInteger(d.index) ||
    d.index! < 0 ||
    d.index! >= quiz.questions.length ||
    !d.selected ||
    typeof d.selected !== "object" ||
    Array.isArray(d.selected) ||
    !Object.entries(d.selected).every(([id, option]) =>
      quiz.questions.some(
        (q) =>
          q.question_id === id && q.options.some((o) => o.option_id === option),
      ),
    )
  )
    return null;
  return {
    version_id: d.version_id,
    submission_id: d.submission_id,
    selected: { ...d.selected },
    index: d.index!,
  };
}
