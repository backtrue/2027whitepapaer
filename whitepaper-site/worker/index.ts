import { Resend } from "resend";
import { notFoundStatus, publicSiteResponse, shouldNoindex } from "./site";

export interface Env {
  ASSETS?: Fetcher;
  DB: D1Database;
  APP_ENV: string;
  SITE_URL: string;
  PDF_VERSION: string;
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  RESEND_REPLY_TO?: string;
  RESEND_SEGMENT_ID?: string;
  RESEND_TOPIC_ID?: string;
  RESEND_WEBHOOK_SECRET?: string;
}
type Claim = {
  id: string;
  fingerprint: string;
  email: string;
  name: string;
  company: string;
  role: string;
  updates: number;
  source: string;
  pdf_version: string;
  status: string;
  created_at: string;
  email_id: string | null;
  contact_id: string | null;
};
class HttpError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
const PDF = "/downloads/2027-marketing-whitepaper-v0.2.pdf";
const CONSENT = "whitepaper-2027-20261210";
const json = (value: unknown, status = 200) => Response.json(value, { status });
export const hash = async (value: string) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  )
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
const ready = (env: Env) =>
  !!(
    env.RESEND_API_KEY &&
    env.RESEND_FROM &&
    env.RESEND_REPLY_TO &&
    env.RESEND_SEGMENT_ID &&
    env.RESEND_TOPIC_ID
  );
const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const uuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
async function bodyText(request: Request, max = 8192) {
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError("請填寫 Email 後領取白皮書");
  let size = 0;
  const parts: Uint8Array[] = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new HttpError("資料較長，請精簡後再試", 413);
    }
    parts.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.byteLength;
  }
  return new TextDecoder().decode(bytes);
}
export function validateClaim(value: unknown) {
  if (!value || typeof value !== "object")
    throw new HttpError("請確認表單內容");
  const b = value as Record<string, unknown>;
  if (!uuid(b.id)) throw new HttpError("請重新整理頁面後領取");
  const field = (key: string, max: number) => {
    const s = b[key] ?? "";
    if (typeof s !== "string" || s.length > max || /[\u0000-\u001f]/.test(s))
      throw new HttpError("請確認表單內容與長度");
    return s.trim();
  };
  const email = field("email", 254).toLowerCase();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email))
    throw new HttpError("請填寫完整的 Email，例如 name@company.com");
  if (b.acceptPrivacy !== true) throw new HttpError("請閱讀並勾選資料使用說明");
  if (typeof b.updates !== "boolean") throw new HttpError("請確認更新訂閱選項");
  if (field("website", 100)) throw new HttpError("請重新開啟表單後再試");
  return {
    id: b.id,
    email,
    name: field("name", 80),
    company: field("company", 120),
    role: field("role", 80),
    updates: b.updates,
    source: field("source", 500),
  };
}
async function resendRequest<T>(
  env: Env,
  path: string,
  method = "GET",
  body?: unknown,
  idempotency?: string,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch("https://api.resend.com" + path, {
      method,
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        ...(idempotency ? { "Idempotency-Key": idempotency } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new HttpError("下載信寄送連線待恢復，請稍後再試", 502);
  }
  if (response.status === 404)
    throw new HttpError("Resend 聯絡人查無紀錄", 404);
  if (!response.ok) throw new HttpError("下載信寄送暫時忙碌，請稍後再試", 502);
  return response.json() as Promise<T>;
}
async function syncContact(env: Env, claim: Claim) {
  let contact: { id: string; unsubscribed: boolean };
  let isNew = false;
  try {
    contact = await resendRequest(
      env,
      "/contacts/" + encodeURIComponent(claim.email),
    );
  } catch (error) {
    if (!(error instanceof HttpError) || error.status !== 404) throw error;
    // 更新選項由獨立 Topic 管理，既有聯絡人的全域退訂狀態保留
    contact = await resendRequest(env, "/contacts", "POST", {
      email: claim.email,
      first_name: claim.name,
      unsubscribed: false,
    });
    isNew = true;
  }
  await env.DB.prepare("UPDATE claim SET contact_id=? WHERE id=?")
    .bind(contact.id, claim.id)
    .run();
  await resendRequest(
    env,
    `/contacts/${encodeURIComponent(contact.id)}/segments/${encodeURIComponent(env.RESEND_SEGMENT_ID!)}`,
    "POST",
  );
  if (claim.updates && (isNew || !contact.unsubscribed)) {
    await resendRequest(
      env,
      `/contacts/${encodeURIComponent(contact.id)}/topics`,
      "PATCH",
      [{ id: env.RESEND_TOPIC_ID, subscription: "opt_in" }],
    );
  }
  return contact.id;
}
async function sendDownload(env: Env, claim: Claim) {
  const base = new URL(env.SITE_URL);
  const url = new URL(PDF, base).href;
  if (
    base.protocol !== "https:" &&
    !(
      env.APP_ENV === "development" &&
      ["localhost", "127.0.0.1"].includes(base.hostname)
    )
  )
    throw new HttpError("下載服務網址設定待完成", 503);
  const greeting = claim.name ? `${escapeHtml(claim.name)}，您好` : "您好";
  return resendRequest<{ id: string }>(
    env,
    "/emails",
    "POST",
    {
      from: env.RESEND_FROM,
      to: [claim.email],
      reply_to: env.RESEND_REPLY_TO,
      subject: "您的《2027 行銷人才職能白皮書》",
      html: `<div style="background:#f8fbfa;padding:36px 20px;font-family:Arial,'Microsoft JhengHei',sans-serif;color:#273849"><div style="max-width:580px;margin:auto"><p style="color:#255c57;font-weight:bold">ThinkWithBlack｜小黑老師</p><h1 style="font-size:26px;line-height:1.5">2027 行銷人才職能白皮書</h1><p>${greeting}</p><p style="line-height:1.9">您的白皮書已備妥。從行銷專業與 AI 工作能力，找到團隊互補的配置，將專業判斷留成可持續使用的方法</p><p style="margin:32px 0"><a href="${escapeHtml(url)}" style="display:inline-block;padding:14px 24px;background:#255c57;color:white;border-radius:9px;text-decoration:none">下載完整 PDF</a></p><p><a href="${escapeHtml(new URL("/read/overview", base).href)}">閱讀章節重點</a></p><p style="font-size:13px;color:#65746f;line-height:1.8">作者：邱煜庭（小黑老師）<br>版本：${escapeHtml(claim.pdf_version)} 審閱版<br>有想法或合作需求，直接回覆這封信即可</p><p style="font-size:12px;color:#65746f">這封信由您在白皮書網站填寫的領取表單寄送</p></div></div>`,
      text: `您好\n\n2027 行銷人才職能白皮書\n作者：邱煜庭（小黑老師）\n版本：${claim.pdf_version} 審閱版\n\n下載完整 PDF：${url}\n章節重點：${new URL("/read/overview", base).href}\n\n有想法或合作需求，直接回覆這封信即可`,
      tags: [
        { name: "publication", value: "whitepaper-2027" },
        { name: "claim_id", value: claim.id },
      ],
    },
    `whitepaper/${claim.id}`,
  );
}
function claimResult(claim: Claim) {
  const confirmed = [
    "sent",
    "delivered",
    "bounced",
    "complained",
    "failed_delivery",
  ].includes(claim.status);
  return {
    id: claim.id,
    status: claim.status,
    download: confirmed ? PDF : null,
    version: claim.pdf_version,
    message:
      claim.status === "delivered"
        ? "下載信已送達，您也可以直接下載 PDF"
        : claim.status === "sent"
          ? "下載信已交付寄送，您也可以直接下載 PDF"
          : claim.status === "pending"
            ? "正在準備下載信，請稍後再次確認"
            : "領取紀錄已保留，您可以直接下載 PDF",
  };
}
async function claimRoute(request: Request, env: Env) {
  if (request.headers.get("Origin") !== new URL(request.url).origin)
    throw new HttpError("請從白皮書網站填寫表單", 403);
  if (
    !request.headers
      .get("Content-Type")
      ?.toLowerCase()
      .startsWith("application/json")
  )
    throw new HttpError("請從白皮書表單領取", 415);
  let value: unknown;
  try {
    value = JSON.parse(await bodyText(request));
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError("請確認表單內容");
  }
  const input = validateClaim(value);
  if (!ready(env))
    throw new HttpError("下載信服務設定中，請先閱讀章節重點", 503);
  const fingerprint = await hash(JSON.stringify(input));
  let saved = await env.DB.prepare("SELECT * FROM claim WHERE id=?")
    .bind(input.id)
    .first<Claim>();
  if (saved && saved.fingerprint !== fingerprint)
    throw new HttpError("表單內容已更新，請重新領取", 409);
  if (saved && saved.email_id) return json(claimResult(saved));
  if (!saved) {
    const cutoff = new Date(Date.now() - 60000).toISOString();
    const recent = await env.DB.prepare(
      "SELECT id FROM claim WHERE email=? AND created_at>? LIMIT 1",
    )
      .bind(input.email, cutoff)
      .first();
    if (recent) throw new HttpError("請先查看信箱，或於一分鐘後再領取", 429);
    const ip = request.headers.get("CF-Connecting-IP") ?? "local";
    const key = await hash(env.RESEND_API_KEY + ip);
    const window = Math.floor(Date.now() / 600000);
    const limit = await env.DB.prepare(
      "INSERT INTO rate_limit(key,window,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN window=excluded.window THEN count+1 ELSE 1 END,window=excluded.window RETURNING count",
    )
      .bind(key, window)
      .first<{ count: number }>();
    if (limit && limit.count > 15)
      throw new HttpError("領取次數較多，請於十分鐘後再試", 429);
    await env.DB.prepare(
      "INSERT OR IGNORE INTO claim(id,fingerprint,email,name,company,role,updates,consent_version,source,pdf_version,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
    )
      .bind(
        input.id,
        fingerprint,
        input.email,
        input.name,
        input.company,
        input.role,
        Number(input.updates),
        CONSENT,
        input.source,
        env.PDF_VERSION,
        new Date().toISOString(),
      )
      .run();
    saved = await env.DB.prepare("SELECT * FROM claim WHERE id=?")
      .bind(input.id)
      .first<Claim>();
    if (!saved || saved.fingerprint !== fingerprint)
      throw new HttpError("請重新確認表單後再試", 409);
  }
  const now = Date.now();
  const acquired = await env.DB.prepare(
    "UPDATE claim SET lease_until=?,status='pending' WHERE id=? AND lease_until<? AND email_id IS NULL RETURNING id",
  )
    .bind(now + 90000, input.id, now)
    .first();
  if (!acquired)
    return json(
      {
        id: input.id,
        status: "pending",
        download: null,
        version: env.PDF_VERSION,
        message: "正在準備下載信，請稍後再次確認",
      },
      202,
    );
  try {
    await syncContact(env, saved);
    const mail = await sendDownload(env, saved);
    if (!mail.id) throw new HttpError("下載信寄送待確認，請稍後再試", 502);
    // 若送達事件先於寄件回應，依已存事件回填最終狀態
    const event = await env.DB.prepare(
      "SELECT type FROM mail_event WHERE email_id=? AND type IN ('email.delivered','email.bounced','email.complained','email.failed') ORDER BY occurred_at DESC LIMIT 1",
    )
      .bind(mail.id)
      .first<{ type: string }>();
    const status = event ? eventStatus(event.type) : "sent";
    await env.DB.prepare(
      "UPDATE claim SET email_id=?,status=?,lease_until=0,last_error=NULL WHERE id=?",
    )
      .bind(mail.id, status, input.id)
      .run();
    return json(claimResult({ ...saved, status, email_id: mail.id }));
  } catch (error) {
    await env.DB.prepare(
      "UPDATE claim SET status='failed',lease_until=0,last_error='delivery_pending' WHERE id=? AND email_id IS NULL",
    )
      .bind(input.id)
      .run();
    throw error;
  }
}
function eventStatus(type: string) {
  return (
    (
      {
        "email.delivered": "delivered",
        "email.bounced": "bounced",
        "email.complained": "complained",
        "email.failed": "failed_delivery",
      } as Record<string, string>
    )[type] ?? "sent"
  );
}
async function webhookRoute(request: Request, env: Env) {
  if (!env.RESEND_WEBHOOK_SECRET)
    throw new HttpError("收信事件設定待完成", 503);
  const payload = await bodyText(request, 65536);
  let event: { type: string; created_at: string; data: { email_id?: string } };
  const id = request.headers.get("svix-id") ?? "";
  try {
    event = new Resend(env.RESEND_API_KEY || "re_unused").webhooks.verify({
      payload,
      headers: {
        id,
        timestamp: request.headers.get("svix-timestamp") ?? "",
        signature: request.headers.get("svix-signature") ?? "",
      },
      webhookSecret: env.RESEND_WEBHOOK_SECRET,
    }) as typeof event;
  } catch {
    throw new HttpError("請提供有效的事件簽章", 401);
  }
  if (
    !id ||
    typeof event.type !== "string" ||
    typeof event.created_at !== "string" ||
    !event.data ||
    typeof event.data !== "object"
  )
    throw new HttpError("事件內容待確認");
  if (
    ![
      "email.received",
      "inbox.email.received",
      "email.sent",
      "email.delivered",
      "email.bounced",
      "email.complained",
      "email.failed",
    ].includes(event.type)
  )
    return json({ received: true });
  const emailId =
    typeof event.data.email_id === "string" ? event.data.email_id : null;
  await env.DB.prepare(
    "INSERT OR IGNORE INTO mail_event(id,email_id,type,occurred_at,received_at) VALUES(?,?,?,?,?) RETURNING id",
  )
    .bind(id, emailId, event.type, event.created_at, new Date().toISOString())
    .first();
  if (
    emailId &&
    event.type !== "email.received" &&
    event.type !== "inbox.email.received" &&
    event.type !== "email.sent"
  ) {
    // 事件去重保存，重送時依最新事件完成領取狀態同步
    const latest = await env.DB.prepare(
      "SELECT type FROM mail_event WHERE email_id=? AND type IN ('email.delivered','email.bounced','email.complained','email.failed') ORDER BY occurred_at DESC LIMIT 1",
    )
      .bind(emailId)
      .first<{ type: string }>();
    if (latest)
      await env.DB.prepare("UPDATE claim SET status=? WHERE email_id=?")
        .bind(eventStatus(latest.type), emailId)
        .run();
  }
  return json({ received: true });
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    let response: Response;
    try {
      if (url.pathname === "/api/status" && request.method === "GET")
        response = json({
          available: ready(env),
          version: env.PDF_VERSION,
          edition: "審閱版",
        });
      else if (url.pathname === "/api/claim" && request.method === "POST")
        response = await claimRoute(request, env);
      else if (
        url.pathname === "/api/resend/webhook" &&
        request.method === "POST"
      )
        response = await webhookRoute(request, env);
      else if (url.pathname.startsWith("/api/"))
        response = json({ error: "請使用有效的白皮書服務路徑" }, 404);
      else {
        const published = await publicSiteResponse(request, env.ASSETS);
        response = published
          ? published
          : env.ASSETS
            ? await notFoundStatus(await env.ASSETS.fetch(request))
            : new Response("網站準備中", { status: 404 });
      }
    } catch (error) {
      response =
        error instanceof HttpError
          ? json({ error: error.message }, error.status)
          : json(
              { error: "領取服務暫時忙碌，請稍後重試；您可先閱讀章節重點" },
              500,
            );
    }
    const headers = new Headers(response.headers);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    headers.set("X-Frame-Options", "DENY");
    headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()",
    );
    headers.set(
      "Content-Security-Policy",
      `default-src 'self'; script-src 'self' https://www.googletagmanager.com https://connect.facebook.net${env.APP_ENV === "development" ? " 'unsafe-inline'" : ""}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com https://www.google.com https://www.google.com.tw https://www.facebook.com; font-src 'self'; connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com https://www.facebook.com${env.APP_ENV === "development" ? " ws://127.0.0.1:* ws://localhost:*" : ""}; frame-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`,
    );
    if (url.pathname.startsWith("/api/"))
      headers.set("Cache-Control", "no-store");
    if (env.APP_ENV !== "production" || shouldNoindex(url.pathname))
      headers.set("X-Robots-Tag", "noindex, nofollow");
    const policy = headers.get("Content-Security-Policy") ?? "";
    const script = policy
      .split(";")
      .find((part) => part.trim().startsWith("script-src"));
    const type = headers.get("content-type") ?? "";
    if (
      request.method !== "HEAD" &&
      type.includes("html") &&
      script &&
      !script.includes("unsafe-inline")
    ) {
      const html = await response.clone().text();
      const hashes = await jsonLdHashes(html);
      if (hashes.length)
        headers.set(
          "Content-Security-Policy",
          policy.replace("script-src ", `script-src ${hashes.join(" ")} `),
        );
    }
    return new Response(response.body, { status: response.status, headers });
  },
};

/** 正式環境沒有 unsafe-inline，JSON-LD 需要對應的雜湊才不會被內容安全政策擋下。 */
async function jsonLdHashes(html: string): Promise<string[]> {
  const bodies = [
    ...html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    ),
  ].map((match) => match[1]);
  const hashes: string[] = [];
  for (const body of bodies) {
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(body),
    );
    let binary = "";
    for (const byte of new Uint8Array(digest)) binary += String.fromCharCode(byte);
    hashes.push(`'sha256-${btoa(binary)}'`);
  }
  return hashes;
}
