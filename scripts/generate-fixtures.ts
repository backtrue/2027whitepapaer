import { writeFileSync } from "node:fs";
import { developmentQuiz, draftQuiz } from "../fixtures/development";
import { developmentQuizV3 } from "../fixtures/development-v3";
import { developmentQuizV5 } from "../fixtures/development-v5";
import { developmentQuizV6 } from "../fixtures/development-v6";
import { developmentQuizV7 } from "../fixtures/development-v7";
import { developmentQuizV51 } from "../fixtures/development-v5-1";
import { developmentQuizV4 } from "../fixtures/development-v4";
import type { QuizDefinition } from "../worker/model";
import { validateDefinition } from "../worker/engine";
const sql = (v: unknown) =>
  v === undefined || v === null
    ? "NULL"
    : typeof v === "boolean"
      ? String(Number(v))
      : `'${String(v).replaceAll("'", "''").replaceAll("\n", "' || char(10) || '")}'`;
function generate(
  quizzes: QuizDefinition[],
  path: string,
  explanations = false,
) {
  const lines = ["-- 開發測試資料；正式題庫與門檻待作者確認"];
  if (explanations)
    lines.push("ALTER TABLE question ADD COLUMN explanation TEXT;");
  for (const quiz of quizzes) {
    validateDefinition(quiz);
    lines.push(
      `INSERT INTO quiz_version VALUES (${[quiz.version_id, quiz.rules_version, quiz.title, quiz.status, quiz.approved, quiz.development, quiz.notice, quiz.created_at, JSON.stringify(quiz.rules)].map(sql).join(",")});`,
    );
    for (const q of quiz.questions)
      lines.push(
        `INSERT INTO question${explanations ? " (version_id,question_id,axis,type,prompt,options_json,correct_option_id,competency_tag,level_tag,display_order,explanation)" : ""} VALUES (${[quiz.version_id, q.question_id, q.axis, q.type, q.prompt, JSON.stringify(q.options), q.correct_option_id, q.competency_tag, q.level_tag, q.display_order, ...(explanations ? [q.explanation] : [])].map(sql).join(",")});`,
      );
  }
  writeFileSync(path, lines.join("\n") + "\n");
}
generate(
  [developmentQuiz, draftQuiz],
  "migrations/0002_development_fixtures.sql",
);
generate([developmentQuizV3], "migrations/0003_development_scenarios.sql");
generate(
  [developmentQuizV4],
  "migrations/0004_development_question_clarity.sql",
);
generate([developmentQuizV5], "migrations/0005_whitepaper_screening.sql");
generate([developmentQuizV51], "migrations/0006_v5_option_revision.sql");
generate([developmentQuizV6], "migrations/0008_development_stage_scoring.sql");
generate([developmentQuizV7], "migrations/0009_full_matrix_review.sql", true);
console.log("開發測試版本 SQL 已產生");
