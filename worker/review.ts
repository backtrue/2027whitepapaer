import type { Answer, ObjectiveReview } from "../shared/types";
import type { QuizDefinition } from "./model";
import { isFullMatrixQuiz } from "../shared/screening";

export function submittedReview(
  quiz: QuizDefinition,
  answers: Answer[],
): ObjectiveReview[] | undefined {
  if (!isFullMatrixQuiz(quiz)) return undefined;
  const selected = new Map(answers.map((a) => [a.question_id, a.option_id]));
  return [...quiz.questions]
    .sort((a, b) => a.display_order - b.display_order)
    .filter((q) => q.type === "objective")
    .map((q) => {
      const chosen = q.options.find(
        (o) => o.option_id === selected.get(q.question_id),
      );
      const correct = q.options.find(
        (o) => o.option_id === q.correct_option_id,
      );
      if (!chosen || !correct || !q.explanation)
        throw new Error("本次作答解析需確認");
      return {
        question_id: q.question_id,
        axis: q.axis as "M" | "A",
        level_tag: q.level_tag,
        competency_tag: q.competency_tag,
        display_order: q.display_order,
        prompt: q.prompt,
        options: q.options.map((o) => ({
          option_id: o.option_id,
          text: o.text,
        })),
        selected_option: { option_id: chosen.option_id, text: chosen.text },
        correct_option: { option_id: correct.option_id, text: correct.text },
        is_correct: chosen.option_id === correct.option_id,
        explanation: q.explanation,
      };
    });
}
