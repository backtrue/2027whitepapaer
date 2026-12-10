import { adminTestEnv, adminTestHeaders } from "./auth-helpers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { answersAt, setAnswer } from "./helpers";
import type { PublicQuiz, Receipt, Statistics } from "../shared/types";
import { developmentQuiz } from "../fixtures/development";
import { scoreQuiz } from "../worker/engine";
import handler from "../worker/index";

let mf: Miniflare;
let db: D1Database;
const token = "test-only-admin-token-at-least-32-characters";
const auth = await adminTestHeaders(token);
const payload = () => ({
  submission_id: crypto.randomUUID(),
  version_id: "dev-2027-v1",
  answers: answersAt(),
});
const post = (body: unknown, extra: Record<string, string> = {}) =>
  mf.dispatchFetch("http://localhost/api/submissions", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...extra },
    body: JSON.stringify(body),
  });
const get = (path: string, headers?: Record<string, string>) =>
  mf.dispatchFetch(`http://localhost${path}`, { headers });
beforeAll(async () => {
  const bundle = await build({
    entryPoints: ["worker/index.ts"],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    target: "es2022",
  });
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: bundle.outputFiles[0].text,
      compatibilityDate: "2026-12-06",
      d1Databases: ["DB"],
      bindings: {
        APP_ENV: "development",
        ACTIVE_QUIZ_VERSION: "dev-2027-v1",
        ...adminTestEnv(token),
      },
    }),
  );
  db = (await mf.getD1Database("DB")) as unknown as D1Database;
  for (const file of [
    "migrations/0001_schema.sql",
    "migrations/0002_development_fixtures.sql",
    "migrations/0007_difficulty_feedback.sql",
  ])
    await db.exec(
      readFileSync(file, "utf8")
        .split("\n")
        .filter((l) => l && !l.startsWith("--"))
        .join("\n"),
    );
});
afterAll(async () => {
  await mf?.dispose();
});

describe("Workers / D1 整合", () => {
  it("公開題庫恰為 23 題且隱藏正解與規則", async () => {
    const r = await get("/api/quiz");
    expect(r.status).toBe(200);
    const q = (await r.json()) as PublicQuiz;
    expect(q.questions).toHaveLength(23);
    expect(q.development).toBe(true);
    expect(JSON.stringify(q)).not.toContain("correct_option_id");
    expect(r.headers.get("Cache-Control")).toBe("no-store");
  });
  it.each([
    "/api/admin/versions",
    "/api/admin/statistics",
    "/api/admin/export.csv",
  ])("管理資料須經授權 %s", async (path) => {
    expect((await get(path)).status).toBe(401);
    expect((await get(path, { Authorization: "Bearer wrong" })).status).toBe(
      401,
    );
    expect((await get(path, { Authorization: `Bearer ${token}` })).status).toBe(
      401,
    );
  });
  it("測試版題庫由開發環境提供，正式環境維持核准條件", async () => {
    const bindings = { DB: db, ACTIVE_QUIZ_VERSION: "dev-2027-v1" };
    const request = () => new Request("https://quiz.example/api/quiz");
    const development = await handler.fetch(request(), {
      ...bindings,
      APP_ENV: "development",
    });
    expect(development.status).toBe(200);
    expect(await development.json()).toMatchObject({ development: true });
    const production = await handler.fetch(request(), {
      ...bindings,
      APP_ENV: "production",
    });
    expect(production.status).toBe(503);
    expect(await production.json()).toEqual({
      error: "測驗準備中，正式版本確認後開放",
    });
  });
  it("拒絕不合法版本、缺漏、重複、選項、題目與個資", async () => {
    const p = payload();
    const invalid = [
      { ...p, version_id: "unknown" },
      { ...p, submission_id: "non-uuid" },
      { ...p, answers: p.answers.slice(1) },
      { ...p, answers: [...p.answers, p.answers[0]] },
      { ...p, answers: setAnswer(p.answers, "M01", "injected") },
      {
        ...p,
        answers: [
          { question_id: "injected", option_id: "a" },
          ...p.answers.slice(1),
        ],
      },
      { ...p, email: "example@example.com" },
    ];
    for (const body of invalid) expect((await post(body)).status).toBe(400);
    expect(
      (
        await db
          .prepare("SELECT COUNT(*) AS n FROM submission")
          .first<{ n: number }>()
      )?.n,
    ).toBe(0);
  });
  it("草稿版本停止收件", async () => {
    expect(
      (await post({ ...payload(), version_id: "dev-2027-v2" })).status,
    ).toBe(409);
  });
  it("限制來源、資料大小與內容格式", async () => {
    expect(
      (await post(payload(), { Origin: "https://other.example" })).status,
    ).toBe(403);
    expect(
      (await post({ ...payload(), padding: "x".repeat(40000) })).status,
    ).toBe(413);
    expect(
      (
        await mf.dispatchFetch("http://localhost/api/submissions", {
          method: "POST",
          body: "{}",
        })
      ).status,
    ).toBe(415);
    expect(
      (
        await mf.dispatchFetch("http://localhost/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{",
        })
      ).status,
    ).toBe(400);
  });
  it("完成儲存原始答案與伺服器結果，相同 ID 重試只計一次", async () => {
    const p = payload();
    const first = await post(p);
    expect(first.status).toBe(201);
    const receipt = (await first.json()) as Receipt;
    expect(receipt.result.M.level).toBe("M4");
    expect(receipt.result.A.level).toBe("A4");
    const retry = await post({ ...p, answers: [...p.answers].reverse() });
    expect(retry.status).toBe(200);
    expect(await retry.json()).toEqual(receipt);
    const s = await db
      .prepare("SELECT COUNT(*) AS n FROM submission WHERE submission_id=?")
      .bind(p.submission_id)
      .first<{ n: number }>();
    const a = await db
      .prepare("SELECT COUNT(*) AS n FROM answer WHERE submission_id=?")
      .bind(p.submission_id)
      .first<{ n: number }>();
    expect(s?.n).toBe(1);
    expect(a?.n).toBe(23);
    expect(
      (await post({ ...p, answers: setAnswer(p.answers, "M01", "b") })).status,
    ).toBe(409);
  });
  it("並行重試保留唯一完整紀錄", async () => {
    const p = payload();
    const rs = await Promise.all([post(p), post(p), post(p)]);
    expect(rs.every((r) => r.status === 201 || r.status === 200)).toBe(true);
    expect(
      (
        await db
          .prepare("SELECT COUNT(*) AS n FROM answer WHERE submission_id=?")
          .bind(p.submission_id)
          .first<{ n: number }>()
      )?.n,
    ).toBe(23);
  });
  it("相同 ID 並行送出不同答案維持其中一份完整結果", async () => {
    const p = payload(),
      changed = { ...p, answers: setAnswer(p.answers, "M01", "b") };
    const rs = await Promise.all([post(p), post(changed)]);
    expect(rs.map((r) => r.status).sort()).toEqual([201, 409]);
    const saved = await db
      .prepare("SELECT result_json FROM submission WHERE submission_id=?")
      .bind(p.submission_id)
      .first<{ result_json: string }>();
    const answers = (
      await db
        .prepare(
          "SELECT question_id,option_id FROM answer WHERE submission_id=?",
        )
        .bind(p.submission_id)
        .all<{ question_id: string; option_id: string }>()
    ).results;
    expect(JSON.parse(saved!.result_json)).toEqual(
      scoreQuiz(developmentQuiz, answers),
    );
  });
  it("歷史版本與題目可追溯，已完成版本透過新版本調整", async () => {
    await expect(
      db
        .prepare(
          "UPDATE quiz_version SET rules_version='changed' WHERE version_id='dev-2027-v1'",
        )
        .run(),
    ).rejects.toThrow();
    await expect(
      db
        .prepare(
          "UPDATE question SET correct_option_id='b' WHERE version_id='dev-2027-v1' AND question_id='M01'",
        )
        .run(),
    ).rejects.toThrow();
  });
  it("原子式提交遇到資料庫錯誤會保留完整性，同一 ID 可重試成功", async () => {
    const p = payload();
    await db.exec(
      `CREATE TRIGGER simulate_failure BEFORE INSERT ON answer WHEN NEW.submission_id='${p.submission_id}' AND NEW.question_id='M02' BEGIN SELECT RAISE(ABORT,'simulated test failure'); END;`,
    );
    expect((await post(p)).status).toBe(500);
    expect(
      (
        await db
          .prepare("SELECT COUNT(*) AS n FROM submission WHERE submission_id=?")
          .bind(p.submission_id)
          .first<{ n: number }>()
      )?.n,
    ).toBe(0);
    expect(
      (
        await db
          .prepare("SELECT COUNT(*) AS n FROM answer WHERE submission_id=?")
          .bind(p.submission_id)
          .first<{ n: number }>()
      )?.n,
    ).toBe(0);
    await db.exec("DROP TRIGGER simulate_failure;");
    expect((await post(p)).status).toBe(201);
    expect((await post(p)).status).toBe(200);
  });
  it("版本統計、矩陣及 CSV 可由原始答案重算", async () => {
    const stat = (await (
      await get("/api/admin/statistics?version=dev-2027-v1", auth)
    ).json()) as Statistics;
    const rows = (
      await db
        .prepare(
          "SELECT submission_id,result_json FROM submission WHERE version_id='dev-2027-v1'",
        )
        .all<{ submission_id: string; result_json: string }>()
    ).results;
    expect(stat.total).toBe(rows.length);
    expect(stat.located + stat.unpositioned).toBe(stat.total);
    expect(Object.values(stat.M).reduce((a, b) => a + b)).toBe(stat.total);
    expect(Object.values(stat.A).reduce((a, b) => a + b)).toBe(stat.total);
    expect(stat.located).toBe(
      rows.filter((r) => JSON.parse(r.result_json).position).length,
    );
    const csvResponse = await get(
      "/api/admin/export.csv?version=dev-2027-v1",
      auth,
    );
    expect(csvResponse.headers.get("Content-Type")).toContain("text/csv");
    const csv = await csvResponse.text();
    expect(csv.trim().split("\r\n")).toHaveLength(rows.length + 1);
    expect(csv).not.toContain("payload_hash");
    expect(csv).not.toContain("correct_option_id");
    rows.forEach((r) => expect(csv).toContain(r.submission_id));
    const empty = (await (
      await get("/api/admin/statistics?version=dev-2027-v2", auth)
    ).json()) as Statistics;
    expect(empty.total).toBe(0);
    expect(empty.rules_version).toBe("dev-rules-v2");
  });
  it("研究資料庫只保存規格列出的匿名資料與內部一致性雜湊", async () => {
    const cols = (
      await db.prepare("PRAGMA table_info(submission)").all<{ name: string }>()
    ).results.map((r) => r.name);
    expect(cols).toEqual([
      "submission_id",
      "version_id",
      "completed_at",
      "payload_hash",
      "role",
      "experience",
      "industry",
      "result_json",
    ]);
  });
  it("新題庫／規則版本獨立累積，歷史結果與重試保持原值", async () => {
    const old = { ...payload(), answers: setAnswer(answersAt(), "M01", "b") };
    const original = (await (await post(old)).json()) as Receipt;
    expect(original.result.M.status).toBe("below_minimum");
    const changedRules = structuredClone(developmentQuiz.rules);
    changedRules.M.levels[0].conditions = [
      { kind: "min_correct", question_ids: ["M01", "M02"], count: 1 },
    ];
    await db
      .prepare(
        "UPDATE quiz_version SET status='development',rules_json=? WHERE version_id='dev-2027-v2'",
      )
      .bind(JSON.stringify(changedRules))
      .run();
    const script = (
      await build({
        entryPoints: ["worker/index.ts"],
        bundle: true,
        write: false,
        format: "esm",
        platform: "browser",
      })
    ).outputFiles[0].text;
    await mf.setOptions(
      convertV4MiniflareOptions({
        modules: true,
        script,
        compatibilityDate: "2026-12-06",
        d1Databases: ["DB"],
        bindings: {
          APP_ENV: "development",
          ACTIVE_QUIZ_VERSION: "dev-2027-v2",
          ...adminTestEnv(token),
        },
      }),
    );
    const next = {
      ...old,
      submission_id: crypto.randomUUID(),
      version_id: "dev-2027-v2",
    };
    const newReceipt = (await (await post(next)).json()) as Receipt;
    expect(newReceipt.result.M.level).toBe("M4");
    expect(newReceipt.result.rules_version).toBe("dev-rules-v2");
    expect(await (await post(old)).json()).toEqual(original);
    const v2 = (await (
      await get("/api/admin/statistics?version=dev-2027-v2", auth)
    ).json()) as Statistics;
    expect(v2.total).toBe(1);
    expect(v2.M.M4).toBe(1);
  });
  it("正式環境鎖住開發題庫", async () => {
    await mf.setOptions(
      convertV4MiniflareOptions({
        modules: true,
        script: (
          await build({
            entryPoints: ["worker/index.ts"],
            bundle: true,
            write: false,
            format: "esm",
            platform: "browser",
          })
        ).outputFiles[0].text,
        compatibilityDate: "2026-12-06",
        d1Databases: ["DB"],
        bindings: {
          APP_ENV: "production",
          ACTIVE_QUIZ_VERSION: "dev-2027-v1",
          ...adminTestEnv(token),
        },
      }),
    );
    expect((await get("/api/quiz")).status).toBe(503);
    expect((await post(payload())).status).toBe(409);
    db = (await mf.getD1Database("DB")) as unknown as D1Database;
    const s = await db
      .prepare("SELECT submission_id FROM submission LIMIT 1")
      .first<{ submission_id: string }>();
    expect(
      (await post({ ...payload(), submission_id: s!.submission_id })).status,
    ).toBe(409);
  });
});
