import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)],
  );
const content = files("dist/client")
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");
const tokens = [".dev.vars", ".dev.vars.beta"]
  .filter(existsSync)
  .flatMap((file) => {
    return Array.from(
      readFileSync(file, "utf8").matchAll(
        /^(?:ADMIN_TOKEN|ADMIN_SESSION_SECRET|GOOGLE_CLIENT_SECRET)=(.+)$/gm,
      ),
      (match) => match[1],
    );
  });
for (const secret of [
  "correct_option_id",
  "minimum_evidence",
  "payload_hash",
  "rules_json",
  "backtrue@gmail.com",
  ...Object.values(
    JSON.parse(readFileSync("fixtures/explanations-v7.json", "utf8")),
  ),
  ...tokens,
]) {
  if (content.includes(secret)) throw new Error("公開建置包含伺服器專用內容");
}
console.log("PASS：公開建置的內容已通過正解、評分規則與登入密鑰檢查");
