import type { Answer, Axis, Distribution, Statistics } from "../shared/types";
import type { QuizDefinition, StoredSubmission } from "./model";
import { scoreQuiz } from "./engine";

export type RawRecord = { submission: StoredSubmission; answers: Answer[] };
const distribution = (quiz: QuizDefinition, axis: Axis): Distribution =>
  Object.fromEntries(
    [
      ...quiz.rules[axis].levels.map((l) => l.code),
      "below_minimum",
      "undetermined",
    ].map((k) => [k, 0]),
  );
const matrix = (quiz: QuizDefinition) =>
  Object.fromEntries(
    quiz.rules.M.levels.flatMap((m) =>
      quiz.rules.A.levels.map((a) => [`${m.code}:${a.code}`, 0]),
    ),
  );

export function calculateStatistics(
  quiz: QuizDefinition,
  records: RawRecord[],
): Statistics {
  const scored = records.map((r) => ({
    ...r,
    result: scoreQuiz(quiz, r.answers),
  }));
  const result: Statistics = {
    version_id: quiz.version_id,
    rules_version: quiz.rules_version,
    development: quiz.development,
    total: records.length,
    located: 0,
    unpositioned: 0,
    M: distribution(quiz, "M"),
    A: distribution(quiz, "A"),
    matrix: matrix(quiz),
    background: {},
    role_by_experience: [],
    questions: [],
  };
  for (const r of scored) {
    result.M[r.result.M.level ?? r.result.M.status]++;
    result.A[r.result.A.level ?? r.result.A.status]++;
    if (r.result.position) {
      result.matrix[`${r.result.position.M}:${r.result.position.A}`]++;
      result.located++;
    } else result.unpositioned++;
  }
  for (const id of ["role", "experience"]) {
    const q = quiz.questions.find((q) => q.question_id === id)!;
    result.background[id] = q.options.map((o) => {
      const cohort = scored.filter((r) =>
        r.answers.some(
          (a) => a.question_id === id && a.option_id === o.option_id,
        ),
      );
      const M = distribution(quiz, "M"),
        A = distribution(quiz, "A"),
        cells = matrix(quiz);
      let located = 0;
      cohort.forEach((r) => {
        M[r.result.M.level ?? r.result.M.status]++;
        A[r.result.A.level ?? r.result.A.status]++;
        if (r.result.position) {
          cells[`${r.result.position.M}:${r.result.position.A}`]++;
          located++;
        }
      });
      return {
        option_id: o.option_id,
        label: o.text,
        count: cohort.length,
        M,
        A,
        matrix: cells,
        located,
      };
    });
  }
  const roleQ = quiz.questions.find((q) => q.question_id === "role")!,
    experienceQ = quiz.questions.find((q) => q.question_id === "experience")!;
  result.role_by_experience = roleQ.options.flatMap((role) =>
    experienceQ.options.map((experience) => ({
      role: role.text,
      experience: experience.text,
      count: scored.filter(
        (r) =>
          r.submission.role === role.option_id &&
          r.submission.experience === experience.option_id,
      ).length,
    })),
  );
  result.questions = quiz.questions
    .filter((q) => q.axis !== "background")
    .map((q) => {
      const correct =
        q.type === "objective"
          ? scored.filter((r) =>
              r.answers.some(
                (a) =>
                  a.question_id === q.question_id &&
                  a.option_id === q.correct_option_id,
              ),
            ).length
          : null;
      return {
        question_id: q.question_id,
        prompt: q.prompt,
        type: q.type,
        level_tag: q.level_tag,
        denominator: records.length,
        correct,
        correct_rate:
          correct === null || !records.length ? null : correct / records.length,
        options: q.options.map((o) => ({
          option_id: o.option_id,
          text: o.text,
          count: scored.filter((r) =>
            r.answers.some(
              (a) =>
                a.question_id === q.question_id && a.option_id === o.option_id,
            ),
          ).length,
        })),
      };
    });
  return result;
}

const csvCell = (value: unknown) => {
  let text = String(value ?? "");
  if (/^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
};
export function exportCsv(quiz: QuizDefinition, records: RawRecord[]): string {
  const questions = [...quiz.questions].sort(
    (a, b) => a.display_order - b.display_order,
  );
  const header = [
    "submission_id",
    "version_id",
    "rules_version",
    "completed_at",
    "role",
    "experience",
    "industry",
    ...questions.map((q) => `answer_${q.question_id}`),
    "M_status",
    "M_level",
    "A_status",
    "A_level",
    "difficulty_rating",
    "difficulty_rated_at",
  ];
  const lines = records.map(({ submission: s, answers }) => {
    const result = scoreQuiz(quiz, answers),
      selected = new Map(answers.map((a) => [a.question_id, a.option_id]));
    return [
      s.submission_id,
      quiz.version_id,
      quiz.rules_version,
      s.completed_at,
      s.role,
      s.experience,
      s.industry,
      ...questions.map((q) => selected.get(q.question_id)),
      result.M.status,
      result.M.level,
      result.A.status,
      result.A.level,
      s.difficulty_rating,
      s.difficulty_rated_at,
    ];
  });
  return (
    "\uFEFF" +
    [header, ...lines].map((row) => row.map(csvCell).join(",")).join("\r\n") +
    "\r\n"
  );
}
