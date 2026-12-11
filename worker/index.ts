import {
  InputError,
  publicQuiz,
  scoreQuiz,
  validateDefinition,
  validateInput,
} from "./engine";
import type {
  PrivateQuestion,
  QuizDefinition,
  StoredSubmission,
} from "./model";
import { calculateStatistics, exportCsv, type RawRecord } from "./statistics";
import type { Answer, DifficultyRating, Receipt } from "../shared/types";
import { adminAuth, requireAdmin, type AuthEnv } from "./auth";
import { submittedReview } from "./review";
import { publicSiteResponse } from "./documents";
import { shouldNoindex } from "../shared/documents";
import { trackingHosts } from "../shared/tracking";

export interface Env extends AuthEnv {
  DB: D1Database;
  ASSETS?: Fetcher;
  APP_ENV: string;
  ACTIVE_QUIZ_VERSION: string;
}
const json = (value: unknown, status = 200) => Response.json(value, { status });
async function definition(
  db: D1Database,
  id: string,
): Promise<QuizDefinition | null> {
  const row = await db
    .prepare("SELECT * FROM quiz_version WHERE version_id=?")
    .bind(id)
    .first<Record<string, unknown>>();
  if (!row) return null;
  const { results } = await db
    .prepare("SELECT * FROM question WHERE version_id=? ORDER BY display_order")
    .bind(id)
    .all<Record<string, unknown>>();
  const quiz: QuizDefinition = {
    version_id: String(row.version_id),
    rules_version: String(row.rules_version),
    title: String(row.title),
    status: row.status as QuizDefinition["status"],
    approved: Boolean(row.approved),
    development: Boolean(row.development),
    notice: String(row.notice),
    created_at: String(row.created_at),
    rules: JSON.parse(String(row.rules_json)),
    questions: results.map((q) => ({
      question_id: q.question_id,
      axis: q.axis,
      type: q.type,
      prompt: q.prompt,
      options: JSON.parse(String(q.options_json)),
      ...(q.correct_option_id
        ? { correct_option_id: q.correct_option_id }
        : {}),
      ...(typeof q.explanation === "string"
        ? { explanation: q.explanation }
        : {}),
      competency_tag: q.competency_tag,
      level_tag: q.level_tag,
      display_order: q.display_order,
    })) as PrivateQuestion[],
  };
  validateDefinition(quiz);
  return quiz;
}
const available = (quiz: QuizDefinition, env: Env) =>
  (quiz.status === "published" && quiz.approved && !quiz.development) ||
  (env.APP_ENV === "development" &&
    quiz.status === "development" &&
    quiz.development);
const digest = async (text: string) =>
  [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
    ),
  ]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
async function rawRecords(
  db: D1Database,
  version: string,
): Promise<RawRecord[]> {
  const [submissions, answers] = await db.batch([
    db
      .prepare(
        "SELECT s.*, f.rating AS difficulty_rating, f.rated_at AS difficulty_rated_at FROM submission s LEFT JOIN difficulty_feedback f ON f.submission_id=s.submission_id WHERE s.version_id=? ORDER BY s.completed_at,s.submission_id",
      )
      .bind(version),
    db
      .prepare(
        "SELECT submission_id,question_id,option_id FROM answer WHERE version_id=?",
      )
      .bind(version),
  ]);
  const byId = new Map<string, Answer[]>();
  for (const a of answers.results as {
    submission_id: string;
    question_id: string;
    option_id: string;
  }[]) {
    const list = byId.get(a.submission_id) ?? [];
    list.push({ question_id: a.question_id, option_id: a.option_id });
    byId.set(a.submission_id, list);
  }
  return (submissions.results as StoredSubmission[]).map((submission) => ({
    submission,
    answers: byId.get(submission.submission_id) ?? [],
  }));
}

async function readJson(request: Request): Promise<unknown> {
  if (
    request.headers.get("Origin") &&
    request.headers.get("Origin") !== new URL(request.url).origin
  )
    throw new InputError("請從測驗頁面提交", 403);
  if (
    !(request.headers.get("Content-Type") ?? "")
      .toLowerCase()
      .startsWith("application/json")
  )
    throw new InputError("請使用 JSON 提交答案", 415);
  // 透過串流限制實際位元組數，避免依賴客戶端的 Content-Length
  const reader = request.body?.getReader();
  if (!reader) throw new InputError("請提供完整答案");
  let bytes = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 32768) {
      await reader.cancel();
      throw new InputError("答案資料超過可接受大小", 413);
    }
    chunks.push(value);
  }
  const buffer = new Uint8Array(bytes);
  let offset = 0;
  for (const c of chunks) {
    buffer.set(c, offset);
    offset += c.byteLength;
  }
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(buffer));
  } catch {
    throw new InputError("請確認 JSON 格式");
  }
  return body;
}

async function api(request: Request, env: Env): Promise<Response> {
  const path = new URL(request.url).pathname;
  const auth = await adminAuth(request, env);
  if (auth) return auth;
  if (path === "/api/quiz" && request.method === "GET") {
    const quiz = await definition(env.DB, env.ACTIVE_QUIZ_VERSION);
    if (!quiz || !available(quiz, env))
      throw new InputError("測驗準備中，正式版本確認後開放", 503);
    return json(publicQuiz(quiz));
  }
  if (path === "/api/submissions" && request.method === "POST") {
    const body = await readJson(request);
    if (
      !body ||
      typeof body !== "object" ||
      typeof (body as { version_id?: unknown }).version_id !== "string"
    )
      throw new InputError("請提供有效的題庫版本");
    const quiz = await definition(
      env.DB,
      (body as { version_id: string }).version_id,
    );
    if (!quiz) throw new InputError("請使用有效的題庫版本");
    const input = validateInput(body, quiz),
      hash = await digest(JSON.stringify(input));
    if (env.APP_ENV !== "development" && (quiz.development || !quiz.approved))
      throw new InputError("此版本待正式確認，請回到測驗首頁", 409);
    const existing = await env.DB.prepare(
      "SELECT * FROM submission WHERE submission_id=?",
    )
      .bind(input.submission_id)
      .first<StoredSubmission>();
    if (existing) {
      if (existing.payload_hash !== hash)
        throw new InputError("這組提交識別碼已使用，請開始新的測驗", 409);
      return json({
        submission_id: existing.submission_id,
        completed_at: existing.completed_at,
        result: JSON.parse(existing.result_json),
        review: submittedReview(quiz, input.answers),
      } satisfies Receipt);
    }
    if (quiz.version_id !== env.ACTIVE_QUIZ_VERSION || !available(quiz, env))
      throw new InputError("此題庫已停止收件，請回到首頁開始目前版本", 409);
    const result = scoreQuiz(quiz, input.answers),
      completed = new Date().toISOString();
    const backgrounds = Object.fromEntries(
      input.answers
        .filter((a) =>
          ["role", "experience", "industry"].includes(a.question_id),
        )
        .map((a) => [a.question_id, a.option_id]),
    );
    await env.DB.batch([
      env.DB.prepare(
        "INSERT OR IGNORE INTO submission (submission_id,version_id,completed_at,payload_hash,role,experience,industry,result_json) VALUES (?,?,?,?,?,?,?,?)",
      ).bind(
        input.submission_id,
        quiz.version_id,
        completed,
        hash,
        backgrounds.role,
        backgrounds.experience,
        backgrounds.industry,
        JSON.stringify(result),
      ),
      ...input.answers.map((a) =>
        env.DB.prepare(
          "INSERT OR IGNORE INTO answer (submission_id,version_id,question_id,option_id) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM submission WHERE submission_id=? AND payload_hash=?)",
        ).bind(
          input.submission_id,
          quiz.version_id,
          a.question_id,
          a.option_id,
          input.submission_id,
          hash,
        ),
      ),
    ]);
    const saved = await env.DB.prepare(
      "SELECT * FROM submission WHERE submission_id=?",
    )
      .bind(input.submission_id)
      .first<StoredSubmission>();
    if (!saved) throw new Error("Submission transaction did not persist");
    if (saved.payload_hash !== hash)
      throw new InputError("這組提交識別碼已使用，請開始新的測驗", 409);
    return json(
      {
        submission_id: saved.submission_id,
        completed_at: saved.completed_at,
        result: JSON.parse(saved.result_json),
        review: submittedReview(quiz, input.answers),
      } satisfies Receipt,
      201,
    );
  }
  const difficultyPath = path.match(
    /^\/api\/submissions\/([0-9a-f-]{36})\/difficulty$/i,
  );
  if (difficultyPath && request.method === "POST") {
    const body = await readJson(request);
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).length !== 3 ||
      !Object.hasOwn(body, "version_id") ||
      !Object.hasOwn(body, "completed_at") ||
      !Object.hasOwn(body, "rating")
    )
      throw new InputError("請提供測驗完成紀錄與難度評分");
    const { version_id, completed_at, rating } = body as Record<
      string,
      unknown
    >;
    if (
      typeof version_id !== "string" ||
      typeof completed_at !== "string" ||
      typeof rating !== "number" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    )
      throw new InputError("請選擇 1 到 5 顆星");
    const submission = await env.DB.prepare(
      "SELECT s.submission_id,q.development,q.approved FROM submission s JOIN quiz_version q ON q.version_id=s.version_id WHERE s.submission_id=? AND s.version_id=? AND s.completed_at=?",
    )
      .bind(difficultyPath[1], version_id, completed_at)
      .first<{
        submission_id: string;
        development: number;
        approved: number;
      }>();
    if (!submission) throw new InputError("請使用本次測驗的完成紀錄", 404);
    if (
      env.APP_ENV !== "development" &&
      (submission.development || !submission.approved)
    )
      throw new InputError("此版本待正式確認，請回到測驗首頁", 409);
    await env.DB.prepare(
      "INSERT INTO difficulty_feedback (submission_id,rating,rated_at) VALUES (?,?,?) ON CONFLICT(submission_id) DO NOTHING",
    )
      .bind(submission.submission_id, rating, new Date().toISOString())
      .run();
    const saved = await env.DB.prepare(
      "SELECT rating,rated_at FROM difficulty_feedback WHERE submission_id=?",
    )
      .bind(submission.submission_id)
      .first<DifficultyRating>();
    if (!saved) throw new Error("Difficulty feedback did not persist");
    return json(saved);
  }
  if (path.startsWith("/api/admin/")) {
    await requireAdmin(request, env);
    if (request.method !== "GET") throw new InputError("請使用 GET 查詢", 405);
    if (path === "/api/admin/versions") {
      const { results } = await env.DB.prepare(
        "SELECT version_id,rules_version,status,development,title FROM quiz_version ORDER BY created_at DESC",
      ).all();
      return json(results);
    }
    const version =
      new URL(request.url).searchParams.get("version") ??
      env.ACTIVE_QUIZ_VERSION;
    const quiz = await definition(env.DB, version);
    if (!quiz) throw new InputError("請選擇有效的題庫版本", 404);
    if (path === "/api/admin/statistics")
      return json(calculateStatistics(quiz, await rawRecords(env.DB, version)));
    if (path === "/api/admin/export.csv")
      return new Response(exportCsv(quiz, await rawRecords(env.DB, version)), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="quiz-${encodeURIComponent(version)}.csv"`,
        },
      });
  }
  throw new InputError("請使用有效的 API 路徑與方法", 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    let response: Response;
    try {
      if (
        new URL(request.url).pathname === "/admin" &&
        env.ADMIN_ORIGIN &&
        new URL(request.url).origin !== env.ADMIN_ORIGIN
      )
        response = Response.redirect(env.ADMIN_ORIGIN + "/admin", 302);
      else if (new URL(request.url).pathname.startsWith("/api/"))
        response = await api(request, env);
      else {
        const published = await publicSiteResponse(request, env.ASSETS);
        response = published
          ? published
          : env.ASSETS
            ? await env.ASSETS.fetch(request)
            : new Response("Not found", { status: 404 });
      }
    } catch (error) {
      response =
        error instanceof InputError
          ? json({ error: error.message }, error.status)
          : json({ error: "服務暫時忙碌，答案已保留，請稍後重試" }, 500);
    }
    const headers = new Headers(response.headers);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "no-referrer");
    headers.set("X-Frame-Options", "DENY");
    headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()",
    );
    const scripts = [
      env.APP_ENV === "development" ? "'self' 'unsafe-inline'" : "'self'",
      ...trackingHosts.script,
    ].join(" ");
    const connections = [
      env.APP_ENV === "development"
        ? "'self' ws://127.0.0.1:* ws://localhost:*"
        : "'self'",
      ...trackingHosts.connect,
    ].join(" ");
    const images = ["'self'", "data:", "blob:", ...trackingHosts.image].join(
      " ",
    );
    headers.set(
      "Content-Security-Policy",
      `default-src 'self'; script-src ${scripts}; style-src 'self' 'unsafe-inline'; img-src ${images}; font-src 'self'; connect-src ${connections}; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`,
    );
    if (new URL(request.url).pathname.startsWith("/api/"))
      headers.set("Cache-Control", "no-store");
    if (shouldNoindex(new URL(request.url).pathname))
      headers.set("X-Robots-Tag", "noindex, nofollow");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
