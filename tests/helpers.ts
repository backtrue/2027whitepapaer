import { developmentQuiz } from "../fixtures/development";
import type { Answer } from "../shared/types";
export function answersAt(m = 4, a = 4): Answer[] {
  return developmentQuiz.questions.map((q) => ({
    question_id: q.question_id,
    option_id:
      q.axis === "background"
        ? q.options[0].option_id
        : q.axis === "M"
          ? Number(q.level_tag.slice(1)) <= m
            ? "a"
            : "b"
          : Number(q.level_tag.slice(1)) <= a
            ? q.type === "objective"
              ? "a"
              : "yes"
            : q.type === "objective"
              ? "b"
              : "no_experience",
  }));
}
export function setAnswer(
  answers: Answer[],
  id: string,
  option: string,
): Answer[] {
  return answers.map((a) =>
    a.question_id === id ? { ...a, option_id: option } : a,
  );
}
