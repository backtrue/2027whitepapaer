import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import worker, { type Env } from "../worker/index";

let mf: Miniflare, env: Env;
let calls: { path: string; method: string; body: any; headers: Headers }[];
const origin = "https://whitepaper.test";
const secret = "whsec_" + Buffer.from("a".repeat(32)).toString("base64");
const input = (overrides: Record<string, unknown> = {}) => ({
  id: crypto.randomUUID(),
  email: "reader@example.com",
  name: "讀者",
  company: "示例公司",
  role: "行銷主管",
  updates: false,
  acceptPrivacy: true,
  source: "utm_source=research",
  website: "",
  ...overrides,
});
const request = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(origin + "/api/claim", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
const run = (r: Request) => worker.fetch(r, env);
it("原生閱讀頁關閉外部框架並保留頁面保護", async () => {
  const response = await worker.fetch(new Request(origin + "/api/status"), { ...env, APP_ENV: "production" });
  const directives = response.headers.get("Content-Security-Policy")!.split(";").map((s) => s.trim());
  expect(directives.find((s) => s.startsWith("frame-src "))).toBe("frame-src 'none'");
  expect(directives).toContain("frame-ancestors 'none'");
  const scripts = directives.find((s) => s.startsWith("script-src "))!;
  expect(scripts).toContain("https://www.googletagmanager.com");
  expect(scripts).toContain("https://connect.facebook.net");
  expect(scripts).not.toContain("'unsafe-inline'");
  expect(scripts).not.toContain("'unsafe-eval'");
  expect(directives.find((s) => s.startsWith("connect-src "))).toContain("https://*.google-analytics.com");
  expect(directives.find((s) => s.startsWith("img-src "))).toContain("https://www.facebook.com");
  expect(response.headers.get("X-Frame-Options")).toBe("DENY");
});
function provider(
  options: {
    existing?: boolean;
    unsubscribed?: boolean;
    sendFailure?: boolean;
    stateful?: boolean;
  } = {},
) {
  let createdContact: { id: string; unsubscribed: boolean } | undefined;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string | URL, init?: RequestInit) => {
      const path = new URL(String(url)).pathname,
        method = init?.method || "GET";
      const body = init?.body ? JSON.parse(String(init.body)) : null;
      calls.push({ path, method, body, headers: new Headers(init?.headers) });
      if (path.startsWith("/contacts/") && method === "GET")
        return createdContact
          ? Response.json(createdContact)
          : options.existing
            ? Response.json({
                id: "contact-1",
                unsubscribed: !!options.unsubscribed,
              })
            : Response.json({ name: "not_found" }, { status: 404 });
      if (path === "/contacts" && method === "POST") {
        if (options.stateful)
          createdContact = { id: "contact-1", unsubscribed: body.unsubscribed };
        return Response.json({ id: "contact-1" });
      }
      if (path === "/emails") {
        if (options.sendFailure)
          return Response.json(
            { name: "rate_limit_exceeded" },
            { status: 429 },
          );
        return Response.json({ id: "mail-1" });
      }
      return Response.json({ id: "contact-1" });
    }),
  );
}
beforeEach(async () => {
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: 'export default {fetch(){return new Response("ok")}}',
      compatibilityDate: "2026-12-06",
      d1Databases: ["DB"],
    }),
  );
  const db = await mf.getD1Database("DB");
  const sql = readFileSync(
    new URL("../migrations/0001_whitepaper.sql", import.meta.url),
    "utf8",
  );
  for (const statement of sql.split(";").filter((x) => x.trim()))
    await db.prepare(statement).run();
  env = {
    DB: db as unknown as D1Database,
    APP_ENV: "development",
    SITE_URL: origin,
    PDF_VERSION: "v0.2",
    RESEND_API_KEY: "re_test",
    RESEND_FROM: "小黑老師 <whitepaper@example.com>",
    RESEND_REPLY_TO: "reply@example.com",
    RESEND_SEGMENT_ID: "segment-1",
    RESEND_TOPIC_ID: "topic-1",
    RESEND_WEBHOOK_SECRET: secret,
  };
  calls = [];
  provider();
});
afterEach(async () => {
  vi.unstubAllGlobals();
  await mf?.dispose();
});

describe("Email 領取與 Resend 串接", () => {
  it("保存領取、依 Topic 管理更新選項、同步分群並寄送同版下載信", async () => {
    const b = input();
    const response = await run(request(b));
    expect(response.status).toBe(200);
    const result = (await response.json()) as any;
    expect(result.status).toBe("sent");
    expect(result.download).toContain("v0.2.pdf");
    expect(JSON.stringify(result)).not.toContain(b.email);
    const record = await env.DB.prepare("SELECT * FROM claim WHERE id=?")
      .bind(b.id)
      .first<any>();
    expect(record.email).toBe(b.email);
    expect(record.company).toBe("示例公司");
    expect(record.email_id).toBe("mail-1");
    expect(record.contact_id).toBe("contact-1");
    expect(record.updates).toBe(0);
    const create = calls.find(
      (c) => c.path === "/contacts" && c.method === "POST",
    )!;
    expect(create.body.unsubscribed).toBe(false);
    expect(calls.some((c) => c.path.endsWith("/segments/segment-1"))).toBe(
      true,
    );
    expect(calls.some((c) => c.path.endsWith("/topics"))).toBe(false);
    const mail = calls.find((c) => c.path === "/emails")!;
    expect(mail.body.reply_to).toBe(env.RESEND_REPLY_TO);
    expect(mail.body.to).toEqual([b.email]);
    expect(mail.body.html).toContain(origin + result.download);
    expect(mail.body.html).toContain("閱讀章節重點");
    expect(mail.body.text).toContain("章節重點：" + origin + "/read/overview");
    expect(mail.headers.get("Idempotency-Key")).toContain(b.id);
  });
  it("明確訂閱的新讀者才加入更新 Topic，信件內容轉義姓名", async () => {
    const r = await run(
      request(input({ updates: true, name: "<script>alert(1)</script>" })),
    );
    expect(r.status).toBe(200);
    expect(
      calls.find((c) => c.path === "/contacts" && c.method === "POST")!.body
        .unsubscribed,
    ).toBe(false);
    expect(calls.find((c) => c.path.endsWith("/topics"))!.body).toEqual([
      { id: "topic-1", subscription: "opt_in" },
    ]);
    const html = calls.find((c) => c.path === "/emails")!.body.html;
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
  it("既有全域退訂者保持退訂，依領取動作寄單次下載信", async () => {
    provider({ existing: true, unsubscribed: true });
    expect((await run(request(input({ updates: true })))).status).toBe(200);
    expect(
      calls.filter((c) => c.method === "PATCH" || c.path === "/contacts"),
    ).toHaveLength(0);
    expect(calls.filter((c) => c.path === "/emails")).toHaveLength(1);
  });
  it("先略過更新的讀者，後續主動勾選時可以加入更新 Topic", async () => {
    provider({ stateful: true });
    const first = input({ updates: false });
    expect((await run(request(first))).status).toBe(200);
    expect(calls.some((c) => c.path.endsWith("/topics"))).toBe(false);
    await env.DB.prepare("UPDATE claim SET created_at=? WHERE id=?")
      .bind(new Date(Date.now() - 120000).toISOString(), first.id)
      .run();
    expect((await run(request(input({ updates: true })))).status).toBe(200);
    expect(
      calls.filter((c) => c.path === "/contacts" && c.method === "POST"),
    ).toHaveLength(1);
    expect(calls.find((c) => c.path.endsWith("/topics"))!.body).toEqual([
      { id: "topic-1", subscription: "opt_in" },
    ]);
  });
  it("既有讀者此次略過更新選項時，保留其他訂閱與個人資料", async () => {
    provider({ existing: true, unsubscribed: false });
    expect((await run(request(input()))).status).toBe(200);
    expect(calls.some((c) => c.method === "PATCH")).toBe(false);
  });
  it("同次表單重送只建立一份領取、寄送一次，相同識別碼更改內容回應409", async () => {
    const b = input();
    expect((await run(request(b))).status).toBe(200);
    expect((await run(request(b))).status).toBe(200);
    expect(calls.filter((c) => c.path === "/emails")).toHaveLength(1);
    expect(
      (await run(request({ ...b, email: "other@example.com" }))).status,
    ).toBe(409);
    expect(
      (await env.DB.prepare("SELECT COUNT(*) AS n FROM claim").first<any>()).n,
    ).toBe(1);
  });
  it("寄送失敗保留紀錄，使用同一冪等識別碼重試", async () => {
    const b = input();
    provider({ sendFailure: true });
    expect((await run(request(b))).status).toBe(502);
    expect(
      (
        await env.DB.prepare("SELECT status FROM claim WHERE id=?")
          .bind(b.id)
          .first<any>()
      ).status,
    ).toBe("failed");
    provider({ existing: true });
    expect((await run(request(b))).status).toBe(200);
    const mails = calls.filter((c) => c.path === "/emails");
    expect(mails).toHaveLength(2);
    expect(mails[0].headers.get("Idempotency-Key")).toBe(
      mails[1].headers.get("Idempotency-Key"),
    );
  });
  it("服務設定缺項時回傳503，表單資料維持在客戶端", async () => {
    delete env.RESEND_API_KEY;
    const r = await run(request(input()));
    expect(r.status).toBe(503);
    expect(calls).toHaveLength(0);
    expect(
      (await env.DB.prepare("SELECT COUNT(*) AS n FROM claim").first<any>()).n,
    ).toBe(0);
  });
  it("拒絕跨站、錯誤格式、過大內容、無效Email、缺同意及蜜罐", async () => {
    expect(
      (await run(request(input(), { Origin: "https://other.test" }))).status,
    ).toBe(403);
    expect(
      (await run(request(input(), { "Content-Type": "text/plain" }))).status,
    ).toBe(415);
    for (const b of [
      input({ email: "bad" }),
      input({ acceptPrivacy: false }),
      input({ website: "https://spam.test" }),
      input({ name: "x".repeat(81) }),
      input({ updates: "yes" }),
    ])
      expect((await run(request(b))).status).toBe(400);
    expect((await run(request(input({ name: "x".repeat(9000) })))).status).toBe(
      413,
    );
    expect(calls).toHaveLength(0);
  });
  it("同Email短時間重複領取回應429", async () => {
    expect((await run(request(input()))).status).toBe(200);
    expect((await run(request(input()))).status).toBe(429);
  });
  it("同次並行重試依資料庫租約只交付一次寄送", async () => {
    const b = input();
    const results = await Promise.all([run(request(b)), run(request(b))]);
    expect(results.every((r) => [200, 202].includes(r.status))).toBe(true);
    expect(calls.filter((c) => c.path === "/emails")).toHaveLength(1);
  });
});
function signedEvent(
  id: string,
  type: string,
  emailId = "mail-1",
  timestamp = Math.floor(Date.now() / 1000),
  createdAt = new Date().toISOString(),
) {
  const body = JSON.stringify({
    type,
    created_at: createdAt,
    data: { email_id: emailId },
  });
  const sig = createHmac("sha256", Buffer.from(secret.slice(6), "base64"))
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64");
  return new Request(origin + "/api/resend/webhook", {
    method: "POST",
    headers: {
      "svix-id": id,
      "svix-timestamp": String(timestamp),
      "svix-signature": "v1," + sig,
      "Content-Type": "application/json",
    },
    body,
  });
}
describe("收寄信事件與私密資料保護", () => {
  it("事件保存後狀態更新暫時失敗，重送可完成同步並保留單一事件", async () => {
    await run(request(input()));
    const actualDb = env.DB;
    let failOnce = true;
    env.DB = {
      prepare(sql: string) {
        if (sql === "UPDATE claim SET status=? WHERE email_id=?" && failOnce) {
          failOnce = false;
          throw new Error("injected transient database failure");
        }
        return actualDb.prepare(sql);
      },
    } as D1Database;
    const now = new Date().toISOString();
    expect(
      (
        await run(
          signedEvent(
            "event-retry",
            "email.delivered",
            "mail-1",
            undefined,
            now,
          ),
        )
      ).status,
    ).toBe(500);
    expect(
      (await actualDb.prepare("SELECT status FROM claim").first<any>()).status,
    ).toBe("sent");
    expect(
      (
        await run(
          signedEvent(
            "event-retry",
            "email.delivered",
            "mail-1",
            undefined,
            now,
          ),
        )
      ).status,
    ).toBe(200);
    expect(
      (await actualDb.prepare("SELECT status FROM claim").first<any>()).status,
    ).toBe("delivered");
    expect(
      (
        await actualDb
          .prepare("SELECT COUNT(*) AS n FROM mail_event")
          .first<any>()
      ).n,
    ).toBe(1);
  });
  it("驗證送達事件並去重，舊事件保持目前最新狀態", async () => {
    await run(request(input()));
    const now = new Date().toISOString();
    expect(
      (
        await run(
          signedEvent("event-1", "email.delivered", "mail-1", undefined, now),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await run(
          signedEvent("event-1", "email.delivered", "mail-1", undefined, now),
        )
      ).status,
    ).toBe(200);
    expect(
      (await env.DB.prepare("SELECT status FROM claim").first<any>()).status,
    ).toBe("delivered");
    await run(
      signedEvent(
        "event-0",
        "email.bounced",
        "mail-1",
        undefined,
        "2020-01-01T00:00:00Z",
      ),
    );
    expect(
      (await env.DB.prepare("SELECT status FROM claim").first<any>()).status,
    ).toBe("delivered");
    expect(
      (
        await env.DB.prepare(
          "SELECT COUNT(*) AS n FROM mail_event",
        ).first<any>()
      ).n,
    ).toBe(2);
  });
  it.each(["email.received", "inbox.email.received"])(
    "收信事件 %s 保存識別資訊，信件本體由 Resend 承接",
    async (type) => {
      const r = await run(signedEvent("event-inbound", type, "inbound-1"));
      expect(r.status).toBe(200);
      expect(
        await env.DB.prepare("SELECT email_id,type FROM mail_event").first(),
      ).toEqual({ email_id: "inbound-1", type });
    },
  );
  it("拒絕無效簽章及過期重播", async () => {
    const invalid = new Request(origin + "/api/resend/webhook", {
      method: "POST",
      body: "{}",
    });
    expect((await run(invalid)).status).toBe(401);
    expect(
      (
        await run(
          signedEvent(
            "old-event",
            "email.delivered",
            "mail-1",
            Math.floor(Date.now() / 1000) - 3600,
          ),
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await env.DB.prepare(
          "SELECT COUNT(*) AS n FROM mail_event",
        ).first<any>()
      ).n,
    ).toBe(0);
  });
  it("送達事件早於寄件回應時可對回狀態", async () => {
    await run(signedEvent("early", "email.delivered"));
    expect(((await (await run(request(input()))).json()) as any).status).toBe(
      "delivered",
    );
  });
  it("公開API輸出服務狀態，內部名單保留私有", async () => {
    const r = await run(new Request(origin + "/api/status"));
    expect(await r.json()).toEqual({
      available: true,
      version: "v0.2",
      edition: "審閱版",
    });
    const list = await run(new Request(origin + "/api/claims"));
    expect(list.status).toBe(404);
    expect(r.headers.get("Cache-Control")).toBe("no-store");
    expect(r.headers.get("X-Robots-Tag")).toContain("noindex");
  });
});
