import { createRemoteJWKSet, jwtVerify, SignJWT, customFetch } from "jose";
import { InputError } from "./engine";

export interface AuthEnv {
  ADMIN_ORIGIN?: string;
  ADMIN_SESSION_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
}
export const ADMIN_EMAIL = "backtrue@gmail.com";
const SESSION = "__Host-quiz_admin",
  FLOW = "__Host-quiz_google";
const googleKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
  { [customFetch]: (url, init) => fetch(url, init) },
);
function origin(env: AuthEnv) {
  if (!env.ADMIN_ORIGIN) throw new InputError("Google 登入設定待完成", 503);
  const value = new URL(env.ADMIN_ORIGIN);
  if (
    value.origin !== env.ADMIN_ORIGIN ||
    !["https:", "http:"].includes(value.protocol)
  )
    throw new InputError("Google 登入設定待完成", 503);
  return value.origin;
}
function key(env: AuthEnv) {
  if (!env.ADMIN_SESSION_SECRET || env.ADMIN_SESSION_SECRET.length < 32)
    throw new InputError("Google 登入設定待完成", 503);
  return new TextEncoder().encode(env.ADMIN_SESSION_SECRET);
}
function cookie(request: Request, name: string) {
  const found = (request.headers.get("Cookie") ?? "")
    .split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith(name + "="));
  return found?.slice(name.length + 1) ?? "";
}
function setCookie(name: string, value: string, seconds: number) {
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${seconds}`;
}
async function sign(
  env: AuthEnv,
  audience: string,
  subject: string,
  claims: Record<string, unknown>,
  exp: number,
) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(origin(env))
    .setAudience(audience)
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(key(env));
}
async function verify(
  request: Request,
  env: AuthEnv,
  name: string,
  audience: string,
) {
  const secret = key(env),
    issuer = origin(env),
    value = cookie(request, name);
  if (!value || value.length > 8192)
    throw new InputError("請先使用 Google 登入", 401);
  try {
    return (
      await jwtVerify(value, secret, {
        issuer,
        audience,
        algorithms: ["HS256"],
        requiredClaims: ["sub", "exp", "iat"],
      })
    ).payload;
  } catch {
    throw new InputError("請重新使用 Google 登入", 401);
  }
}
export async function requireAdmin(request: Request, env: AuthEnv) {
  if (new URL(request.url).origin !== origin(env))
    throw new InputError("請從後台網址登入", 401);
  const claims = await verify(request, env, SESSION, "quiz-admin");
  if (
    claims.email !== ADMIN_EMAIL ||
    claims.provider !== "google" ||
    typeof claims.sub !== "string" ||
    !claims.sub
  )
    throw new InputError("此帳號的後台存取權限受限", 403);
  return { email: ADMIN_EMAIL, sub: claims.sub! };
}
function redirect(location: string, cookies: string[] = []) {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "no-store",
  });
  for (const value of cookies) headers.append("Set-Cookie", value);
  return new Response(null, { status: 302, headers });
}
export async function adminAuth(
  request: Request,
  env: AuthEnv,
): Promise<Response | null> {
  const url = new URL(request.url),
    path = url.pathname;
  if (!path.startsWith("/api/auth/")) return null;
  const canonical = origin(env);
  if (url.origin !== canonical)
    return request.method === "GET"
      ? redirect(canonical + path + url.search)
      : new Response(null, { status: 403 });
  if (path === "/api/auth/session" && request.method === "GET")
    return Response.json(await requireAdmin(request, env));
  if (path === "/api/auth/logout" && request.method === "POST") {
    if (request.headers.get("Origin") !== canonical)
      throw new InputError("請從後台頁面登出", 403);
    const headers = new Headers({ "Content-Type": "application/json" });
    headers.append("Set-Cookie", setCookie(SESSION, "", 0));
    headers.append("Set-Cookie", setCookie(FLOW, "", 0));
    return new Response(JSON.stringify({ loggedOut: true }), { headers });
  }
  if (path === "/api/auth/google/start" && request.method === "GET") {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET)
      throw new InputError("Google 登入設定待完成", 503);
    const state = crypto.randomUUID(),
      nonce = crypto.randomUUID();
    const verifier = Array.from(
      crypto.getRandomValues(new Uint8Array(32)),
      (x) => x.toString(16).padStart(2, "0"),
    ).join("");
    const hash = new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)),
    );
    const challenge = btoa(String.fromCharCode(...hash))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    const flow = await sign(
      env,
      "quiz-oauth-state",
      state,
      { nonce, verifier },
      Math.floor(Date.now() / 1000) + 600,
    );
    const login = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    login.search = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      redirect_uri: canonical + "/api/auth/google/callback",
      response_type: "code",
      scope: "openid email",
      state,
      nonce,
      code_challenge: challenge,
      code_challenge_method: "S256",
      prompt: "select_account",
      login_hint: ADMIN_EMAIL,
    }).toString();
    return redirect(login.href, [setCookie(FLOW, flow, 600)]);
  }
  if (path === "/api/auth/google/callback" && request.method === "GET") {
    const clear = setCookie(FLOW, "", 0);
    try {
      const flow = await verify(request, env, FLOW, "quiz-oauth-state");
      const code = url.searchParams.get("code");
      if (
        url.searchParams.get("error") ||
        !code ||
        code.length > 4096 ||
        url.searchParams.get("state") !== flow.sub ||
        typeof flow.verifier !== "string" ||
        typeof flow.nonce !== "string" ||
        !env.GOOGLE_CLIENT_ID ||
        !env.GOOGLE_CLIENT_SECRET
      )
        throw new Error("Invalid login callback");
      const exchange = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri: canonical + path,
          grant_type: "authorization_code",
          code_verifier: flow.verifier,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!exchange.ok) throw new Error("Login exchange failed");
      const tokens = (await exchange.json()) as { id_token?: string };
      if (!tokens.id_token) throw new Error("Missing login identity");
      const { payload } = await jwtVerify(tokens.id_token, googleKeys, {
        issuer: ["https://accounts.google.com", "accounts.google.com"],
        audience: env.GOOGLE_CLIENT_ID,
        algorithms: ["RS256"],
        requiredClaims: [
          "sub",
          "email",
          "email_verified",
          "nonce",
          "iat",
          "exp",
        ],
        maxTokenAge: "1h",
      });
      if (
        payload.nonce !== flow.nonce ||
        typeof payload.sub !== "string" ||
        !payload.sub ||
        (payload.azp !== undefined && payload.azp !== env.GOOGLE_CLIENT_ID) ||
        (Array.isArray(payload.aud) &&
          payload.aud.length > 1 &&
          payload.azp !== env.GOOGLE_CLIENT_ID)
      )
        throw new Error("Login identity mismatch");
      if (payload.email !== ADMIN_EMAIL || payload.email_verified !== true)
        return redirect(canonical + "/admin?login=denied", [
          clear,
          setCookie(SESSION, "", 0),
        ]);
      const now = Math.floor(Date.now() / 1000),
        expiry = Math.min(payload.exp!, now + 3600);
      const session = await sign(
        env,
        "quiz-admin",
        payload.sub!,
        { email: ADMIN_EMAIL, provider: "google" },
        expiry,
      );
      return redirect(canonical + "/admin", [
        clear,
        setCookie(SESSION, session, expiry - now),
      ]);
    } catch {
      return redirect(canonical + "/admin?login=retry", [clear]);
    }
  }
  throw new InputError("請使用有效的登入路徑與方法", 404);
}
