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
    const token = readFileSync(file, "utf8").match(/^ADMIN_TOKEN=(.+)$/m)?.[1];
    return token ? [token] : [];
  });
for (const secret of [
  "correct_option_id",
  "minimum_evidence",
  "payload_hash",
  "rules_json",
  ...tokens,
]) {
  if (content.includes(secret)) throw new Error("公開建置包含伺服器專用內容");
}
console.log("PASS：公開建置的內容已通過正解、評分規則與管理金鑰檢查");
