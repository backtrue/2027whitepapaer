import { existsSync, readFileSync, writeFileSync, chmodSync } from "node:fs";
import { randomBytes } from "node:crypto";
let vars = existsSync(".dev.vars") ? readFileSync(".dev.vars", "utf8") : "";
if (!/^ADMIN_SESSION_SECRET=.+$/m.test(vars))
  vars += `\nADMIN_SESSION_SECRET=${randomBytes(48).toString("hex")}\n`;
if (!/^ADMIN_ORIGIN=.+$/m.test(vars))
  vars += "ADMIN_ORIGIN=http://127.0.0.1:5173\n";
writeFileSync(".dev.vars", vars, { mode: 0o600 });
chmodSync(".dev.vars", 0o600);
console.log(
  "本機登入簽章設定已就緒，Google 用戶端設定請依 .dev.vars.example 填入",
);
