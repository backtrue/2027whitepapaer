import { writeFileSync } from "node:fs";
import { developmentQuiz, draftQuiz } from "../fixtures/development";
import { developmentQuizV3 } from "../fixtures/development-v3";
import { developmentQuizV5 } from "../fixtures/development-v5";
import { developmentQuizV4 } from "../fixtures/development-v4";
import type { QuizDefinition } from "../worker/model";
import { validateDefinition } from "../worker/engine";
const sql = (v: unknown) =>
  v === undefined || v === null
    ? "NULL"
    : typeof v === "boolean"
      ? String(Number(v))
      : `'${String(v).replaceAll("'", "''").replaceAll("\n", "' || char(10) || '")}'`;
function generate(quizzes: QuizDefinition[], path: string) {
  const lines = ["-- 開發測試資料；正式題庫與門檻待作者確認"];
  for (const quiz of quizzes) {
    validateDefinition(quiz);
    lines.push(
      `INSERT INTO quiz_version VALUES (${[quiz.version_id, quiz.rules_version, quiz.title, quiz.status, quiz.approved, quiz.development, quiz.notice, quiz.created_at, JSON.stringify(quiz.rules)].map(sql).join(",")});`,
    );
    for (const q of quiz.questions)
      lines.push(
        `INSERT INTO question VALUES (${[quiz.version_id, q.question_id, q.axis, q.type, q.prompt, JSON.stringify(q.options), q.correct_option_id, q.competency_tag, q.level_tag, q.display_order].map(sql).join(",")});`,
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
console.log("開發測試版本 SQL 已產生");
