import { SignJWT } from "jose";
export const adminTestEnv = (secret: string) => ({
  ADMIN_ORIGIN: "http://localhost",
  ADMIN_SESSION_SECRET: secret,
});
export async function adminTestHeaders(
  secret: string,
  email = "backtrue@gmail.com",
) {
  const value = await new SignJWT({ email, provider: "google" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("http://localhost")
    .setAudience("quiz-admin")
    .setSubject("test-google-subject")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(secret));
  return { Cookie: `__Host-quiz_admin=${value}` };
}
