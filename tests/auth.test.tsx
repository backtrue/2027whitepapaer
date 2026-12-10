import { afterEach, describe, expect, it, vi } from "vitest";
import { exportJWK, generateKeyPair, jwtVerify, SignJWT } from "jose";
import { renderToStaticMarkup } from "react-dom/server";
import { adminAuth, requireAdmin, type AuthEnv } from "../worker/auth";
import handler from "../worker/index";
import { GoogleAdminLogin } from "../src/App";

const base = "https://quiz.thinkwithblack.com";
const env: AuthEnv = {
  ADMIN_ORIGIN: base,
  ADMIN_SESSION_SECRET:
    "independent-test-session-secret-at-least-32-characters",
  GOOGLE_CLIENT_ID: "test-client.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "test-server-only-google-secret",
};
const pair = await generateKeyPair("RS256");
const wrongPair = await generateKeyPair("RS256");
const jwk = {
  ...(await exportJWK(pair.publicKey)),
  kid: "google-test-key",
  alg: "RS256",
  use: "sig",
};
const now = () => Math.floor(Date.now() / 1000);
const request = (path: string, cookie = "") =>
  new Request(base + path, { headers: { Cookie: cookie } });
const cookies = (response: Response) => response.headers.getSetCookie();
const cookieValue = (response: Response, name: string) =>
  cookies(response)
    .find((value) => value.startsWith(name + "="))
    ?.split(";")[0] ?? "";
async function flow() {
  const response = (await adminAuth(request("/api/auth/google/start"), env))!;
  const url = new URL(response.headers.get("Location")!);
  return { response, url, cookie: cookieValue(response, "__Host-quiz_google") };
}
async function googleToken(
  nonce: string,
  overrides: Record<string, unknown> = {},
  wrongSignature = false,
) {
  return new SignJWT({
    iss: "https://accounts.google.com",
    aud: env.GOOGLE_CLIENT_ID,
    sub: "google-owner-subject",
    email: "backtrue@gmail.com",
    email_verified: true,
    nonce,
    iat: now(),
    exp: now() + 3600,
    ...overrides,
  })
    .setProtectedHeader({ alg: "RS256", kid: jwk.kid })
    .sign(wrongSignature ? wrongPair.privateKey : pair.privateKey);
}
function exchange(idToken: string, ok = true) {
  const mock = vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    if (url === "https://www.googleapis.com/oauth2/v3/certs")
      return Response.json({ keys: [jwk] });
    if (url === "https://oauth2.googleapis.com/token")
      return Response.json(
        ok ? { id_token: idToken } : { error: "invalid_grant" },
        { status: ok ? 200 : 400 },
      );
    throw new Error("Unexpected authentication destination");
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}
async function session(
  claims: Record<string, unknown> = {},
  secret = env.ADMIN_SESSION_SECRET!,
) {
  const value = await new SignJWT({
    iss: base,
    aud: "quiz-admin",
    sub: "google-owner-subject",
    iat: now(),
    exp: now() + 3600,
    email: "backtrue@gmail.com",
    provider: "google",
    ...claims,
  })
    .setProtectedHeader({ alg: "HS256" })
    .sign(new TextEncoder().encode(secret));
  return "__Host-quiz_admin=" + value;
}
afterEach(() => vi.unstubAllGlobals());

describe("Google 管理者登入", () => {
  it("登入頁提供 Google 連結，公開頁面保護管理者信箱", () => {
    const html = renderToStaticMarkup(<GoogleAdminLogin />);
    expect(html).toContain('href="/api/auth/google/start"');
    expect(html).not.toContain("backtrue@gmail.com");
    expect(html).not.toContain("<input");
    expect(renderToStaticMarkup(<GoogleAdminLogin checking />)).toContain(
      "正在確認登入狀態",
    );
  });
  it("固定 Google 端點、回呼與最低權限，產生限時 state、nonce 與 PKCE", async () => {
    const first = await flow(),
      second = await flow();
    expect(first.url.origin + first.url.pathname).toBe(
      "https://accounts.google.com/o/oauth2/v2/auth",
    );
    expect(first.url.searchParams.get("redirect_uri")).toBe(
      base + "/api/auth/google/callback",
    );
    expect(first.url.searchParams.get("scope")).toBe("openid email");
    expect(first.url.searchParams.has("login_hint")).toBe(false);
    expect(first.url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(first.url.searchParams.get("state")).not.toBe(
      second.url.searchParams.get("state"),
    );
    expect(first.url.searchParams.get("nonce")).not.toBe(
      second.url.searchParams.get("nonce"),
    );
    const { payload } = await jwtVerify(
      first.cookie.split("=")[1],
      new TextEncoder().encode(env.ADMIN_SESSION_SECRET),
      { issuer: base, audience: "quiz-oauth-state" },
    );
    expect(payload.sub).toBe(first.url.searchParams.get("state"));
    expect(payload.nonce).toBe(first.url.searchParams.get("nonce"));
    expect(payload.exp! - payload.iat!).toBe(600);
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(payload.verifier as string),
    );
    expect(Buffer.from(hash).toString("base64url")).toBe(
      first.url.searchParams.get("code_challenge"),
    );
    expect(cookies(first.response)[0]).toMatch(
      /Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=600/,
    );
  });
  it("Google 簽章且已驗證的唯一管理者可取得工作階段及查詢管理 API", async () => {
    const login = await flow();
    const mock = exchange(
      await googleToken(login.url.searchParams.get("nonce")!),
    );
    const response = (await adminAuth(
      request(
        "/api/auth/google/callback?code=one-use-code&state=" +
          login.url.searchParams.get("state"),
        login.cookie,
      ),
      env,
    ))!;
    expect(response.headers.get("Location")).toBe(base + "/admin");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const adminCookie = cookieValue(response, "__Host-quiz_admin");
    expect(adminCookie).not.toBe("");
    expect(
      cookies(response).find((v) => v.startsWith("__Host-quiz_admin=")),
    ).toMatch(/HttpOnly; Secure; SameSite=Lax; Max-Age=3600/);
    expect(
      await requireAdmin(request("/api/admin/versions", adminCookie), env),
    ).toEqual({ email: "backtrue@gmail.com", sub: "google-owner-subject" });
    const status = (await adminAuth(
      request("/api/auth/session", adminCookie),
      env,
    ))!;
    expect(await status.json()).toEqual({
      email: "backtrue@gmail.com",
      sub: "google-owner-subject",
    });
    const tokenRequest = mock.mock.calls.find(([url]) =>
      String(url).endsWith("/token"),
    );
    expect(tokenRequest).toBeDefined();
    const init = (mock.mock.calls as unknown as [string, RequestInit][]).find(
      ([url]) => url.endsWith("/token"),
    )![1];
    const posted = init.body as URLSearchParams;
    expect(posted.get("redirect_uri")).toBe(base + "/api/auth/google/callback");
    expect(posted.get("code_verifier")).toHaveLength(64);
    expect(posted.get("client_secret")).toBe(env.GOOGLE_CLIENT_SECRET);
  });
  it.each([
    { email: "someone@gmail.com" },
    { email: "backtrue@gmail.com.evil.example" },
    { email_verified: false },
    { email_verified: "true" },
  ])("僅允許已驗證的指定電子郵件 %j", async (claims) => {
    const login = await flow();
    exchange(await googleToken(login.url.searchParams.get("nonce")!, claims));
    const response = (await adminAuth(
      request(
        "/api/auth/google/callback?code=test-code&state=" +
          login.url.searchParams.get("state"),
        login.cookie,
      ),
      env,
    ))!;
    expect(response.headers.get("Location")).toBe(base + "/admin?login=denied");
    expect(cookieValue(response, "__Host-quiz_admin")).toBe(
      "__Host-quiz_admin=",
    );
    expect(cookies(response).every((v) => v.includes("Max-Age=0"))).toBe(true);
  });
  it.each([
    { nonce: "wrong" },
    { iss: "https://evil.example" },
    { aud: "another-client" },
    { exp: 1 },
    { iat: now() - 7200 },
    { azp: "another-client" },
    { aud: [env.GOOGLE_CLIENT_ID, "another-client"] },
    { sub: "" },
  ])("驗證 Google 身分憑證的必要限制 %j", async (claims) => {
    const login = await flow();
    exchange(await googleToken(login.url.searchParams.get("nonce")!, claims));
    const response = (await adminAuth(
      request(
        "/api/auth/google/callback?code=test-code&state=" +
          login.url.searchParams.get("state"),
        login.cookie,
      ),
      env,
    ))!;
    expect(response.headers.get("Location")).toBe(base + "/admin?login=retry");
    expect(cookieValue(response, "__Host-quiz_admin")).toBe("");
  });
  it("驗證 Google 簽章及 token 交換成功狀態", async () => {
    for (const validExchange of [true, false]) {
      const login = await flow();
      exchange(
        await googleToken(login.url.searchParams.get("nonce")!, {}, true),
        validExchange,
      );
      const response = (await adminAuth(
        request(
          "/api/auth/google/callback?code=test-code&state=" +
            login.url.searchParams.get("state"),
          login.cookie,
        ),
        env,
      ))!;
      expect(response.headers.get("Location")).toBe(
        base + "/admin?login=retry",
      );
      expect(cookieValue(response, "__Host-quiz_admin")).toBe("");
    }
  });
  it("遺失、竄改、過期 state 及 Google 取消時，停止交換授權碼", async () => {
    const login = await flow();
    const expired = await session({ aud: "quiz-oauth-state", exp: 1 });
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    for (const [query, cookie] of [
      ["code=x&state=" + login.url.searchParams.get("state"), ""],
      ["code=x&state=wrong", login.cookie],
      [
        "code=x&state=" + login.url.searchParams.get("state"),
        login.cookie + "x",
      ],
      [
        "code=x&state=old",
        expired.replace("__Host-quiz_admin", "__Host-quiz_google"),
      ],
      [
        "error=access_denied&state=" + login.url.searchParams.get("state"),
        login.cookie,
      ],
    ]) {
      const response = (await adminAuth(
        request("/api/auth/google/callback?" + query, cookie),
        env,
      ))!;
      expect(response.headers.get("Location")).toBe(
        base + "/admin?login=retry",
      );
      expect(cookieValue(response, "__Host-quiz_admin")).toBe("");
    }
    expect(mock).not.toHaveBeenCalled();
  });
  it.each([
    { email: "someone@gmail.com" },
    { provider: "local" },
    { exp: 1 },
    { iss: "https://evil.example" },
    { aud: "quiz-oauth-state" },
    { sub: "" },
  ])("每次管理請求都驗證工作階段 %j", async (claims) => {
    await expect(
      requireAdmin(request("/api/admin/versions", await session(claims)), env),
    ).rejects.toThrow();
  });
  it("竄改 Cookie、舊金鑰、偽造 Google 標頭及 workers.dev 請求皆無法取用後台", async () => {
    const valid = await session();
    const attempts = [
      new Request(base + "/api/admin/versions", {
        headers: {
          Authorization: "Bearer " + env.ADMIN_SESSION_SECRET,
          "Cf-Access-Authenticated-User-Email": "backtrue@gmail.com",
          "X-Goog-Authenticated-User-Email": "backtrue@gmail.com",
        },
      }),
      request("/api/admin/versions", valid + "x"),
      request(
        "/api/admin/versions",
        await session({}, "another-test-signing-key-at-least-32-characters"),
      ),
      new Request(
        "https://marketing-readiness-2027.backtrue.workers.dev/api/admin/versions",
        { headers: { Cookie: valid } },
      ),
    ];
    for (const attempt of attempts)
      await expect(requireAdmin(attempt, env)).rejects.toThrow();
  });
  it("登出要求同源，清除工作階段及登入流程 Cookie", async () => {
    const denied = new Request(base + "/api/auth/logout", {
      method: "POST",
      headers: { Origin: "https://evil.example" },
    });
    await expect(adminAuth(denied, env)).rejects.toThrow();
    const response = (await adminAuth(
      new Request(base + "/api/auth/logout", {
        method: "POST",
        headers: { Origin: base },
      }),
      env,
    ))!;
    expect(await response.json()).toEqual({ loggedOut: true });
    expect(cookies(response)).toHaveLength(2);
    expect(cookies(response).every((v) => v.includes("Max-Age=0"))).toBe(true);
  });
  it("設定缺少時維持權限限制；公開路徑保持既有流程", async () => {
    expect(await adminAuth(request("/api/quiz"), {})).toBeNull();
    await expect(
      adminAuth(request("/api/auth/google/start"), {}),
    ).rejects.toThrow();
    await expect(
      adminAuth(request("/api/auth/google/start"), {
        ...env,
        GOOGLE_CLIENT_SECRET: undefined,
      }),
    ).rejects.toThrow();
    await expect(
      requireAdmin(request("/api/admin/versions"), {
        ...env,
        ADMIN_SESSION_SECRET: undefined,
      }),
    ).rejects.toThrow();
    const redirect = await handler.fetch(
      new Request(
        "https://marketing-readiness-2027.backtrue.workers.dev/admin",
      ),
      {
        ...env,
        APP_ENV: "development",
        ACTIVE_QUIZ_VERSION: "dev-2027-v6",
        DB: {} as D1Database,
      },
    );
    expect(redirect.status).toBe(302);
    expect(redirect.headers.get("Location")).toBe(base + "/admin");
    expect(redirect.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  });
});
