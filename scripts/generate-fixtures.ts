import { writeFileSync } from "node:fs";
import { developmentQuiz, draftQuiz } from "../fixtures/development";
import { validateDefinition } from "../worker/engine";
const sql = (v: unknown) =>
  v === undefined || v === null
    ? "NULL"
    : typeof v === "boolean"
      ? String(Number(v))
      : `'${String(v).replaceAll("'", "''")}'`;
const lines = ["-- 開發測試資料；正式題庫與門檻待作者確認"];
for (const quiz of [developmentQuiz, draftQuiz]) {
  validateDefinition(quiz);
  lines.push(
    `INSERT INTO quiz_version VALUES (${[quiz.version_id, quiz.rules_version, quiz.title, quiz.status, quiz.approved, quiz.development, quiz.notice, quiz.created_at, JSON.stringify(quiz.rules)].map(sql).join(",")});`,
  );
  for (const q of quiz.questions)
    lines.push(
      `INSERT INTO question VALUES (${[quiz.version_id, q.question_id, q.axis, q.type, q.prompt, JSON.stringify(q.options), q.correct_option_id, q.competency_tag, q.level_tag, q.display_order].map(sql).join(",")});`,
    );
}
writeFileSync(
  "migrations/0002_development_fixtures.sql",
  lines.join("\n") + "\n",
);
console.log("開發測試版本 SQL 已產生");
