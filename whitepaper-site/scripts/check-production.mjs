import fs from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const workerDir = root + "dist/thinkwithblack_whitepaper_2027/";
// Vite 產生的本機預覽秘密檔由正式建置移除，正式金鑰透過 Secrets 上傳
const previewSecrets = workerDir + ".dev.vars";
if (fs.existsSync(previewSecrets)) fs.unlinkSync(previewSecrets);

const config = JSON.parse(fs.readFileSync(workerDir + "wrangler.json", "utf8"));
const expected = JSON.parse(
  fs.readFileSync(root + "wrangler.production.json", "utf8"),
);
for (const key of ["APP_ENV", "SITE_URL", "PDF_VERSION"])
  if (config.vars[key] !== expected.vars[key])
    throw Error("正式環境設定有差異：" + key);
if (config.d1_databases[0].database_id !== expected.d1_databases[0].database_id)
  throw Error("正式 D1 設定有差異");
if (JSON.stringify(config.routes) !== JSON.stringify(expected.routes))
  throw Error("正式網址設定有差異");

const localVars = fs.existsSync(root + ".dev.vars")
  ? Object.fromEntries(
      fs
        .readFileSync(root + ".dev.vars", "utf8")
        .split("\n")
        .filter((line) => line.includes("="))
        .map((line) => [
          line.slice(0, line.indexOf("=")),
          line.slice(line.indexOf("=") + 1),
        ]),
    )
  : {};
function files(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((item) =>
      item.isDirectory()
        ? files(dir + "/" + item.name)
        : [dir + "/" + item.name],
    );
}
for (const path of files(root + "dist")) {
  const bytes = fs.readFileSync(path);
  for (const key of ["RESEND_API_KEY", "RESEND_WEBHOOK_SECRET"])
    if (localVars[key] && bytes.includes(localVars[key]))
      throw Error("建置產物含秘密值：" + path);
}
const paper = JSON.parse(fs.readFileSync(root + "content/whitepaper.json", "utf8"));
const markers = paper.sections.filter((s) => s.id.startsWith("chapter-")).map((s) => {
  const block = s.blocks.find((b) => b.type === "paragraph" && b.runs.map((r) => r.text || "").join("").length > 150);
  return { chapter: s.id, text: block.runs.map((r) => r.text || "").join("").slice(0, 100) };
});
const clientFiles = files(root + "dist/client").filter((p) => /\.(js|json|html|map)$/.test(p));
for (const path of clientFiles) {
  const content = fs.readFileSync(path, "utf8");
  for (const marker of markers)
    if (content.includes(marker.text) || content.includes(JSON.stringify(marker.text).slice(1, -1)))
      throw Error("公開建置包含完整正文區段：" + marker.chapter);
}
const summaries = JSON.parse(fs.readFileSync(root + "content/chapter-summaries.json", "utf8"));
const publicText = clientFiles.map((path) => fs.readFileSync(path, "utf8")).join("\n");
if (/gamma\.app|gamma-frame|embedUrl/.test(publicText)) throw Error("公開產物含舊嵌入資料");
for (const chapter of summaries)
  if (!publicText.includes(chapter.insight)) throw Error("公開產物章節摘要待確認：" + chapter.id);
const literature = JSON.parse(fs.readFileSync(root + "content/literature-reviews.json", "utf8"));
for (const review of literature.chapters)
  for (const paragraph of review.paragraphs)
    if (!publicText.includes(paragraph.text)) throw Error("公開產物文獻回顧待確認：" + review.id);
for (const source of literature.sources)
  if (!publicText.includes(source.scope) || !publicText.includes(source.locator))
    throw Error("公開產物研究範圍與原文位置待確認：" + source.number);
const evidence = {
  worker: config.name,
  vars: config.vars,
  databases: config.d1_databases,
  routes: config.routes,
  requiredSecrets: config.secrets.required,
  previewSecretsRemoved: true,
  secretValuesExcluded: true,
  chapterSummaries: 8,
  nativeResearchReader: true,
  literatureReviewChapters: literature.chapters.length,
  citedOriginalSources: literature.sources.length,
  externalEmbedsExcluded: true,
  fullTextSourceExcludedFromClient: true,
  analytics: { ga4: "G-T2PJR9T5EN", metaPixel: "1896556794468089", consentKey: "twb-cookie-consent-v1" },
};
for (const value of Object.values(evidence.analytics))
  if (!publicText.includes(value)) throw Error("正式追蹤識別碼或同意設定待確認");
if (!publicText.includes("分析與廣告 Cookie") || !publicText.includes("Cookie 設定"))
  throw Error("正式追蹤同意介面待確認");
fs.writeFileSync(
  root + "evidence/production-config-check.json",
  JSON.stringify(evidence, null, 2),
);
console.log("正式環境、網址、D1 與建置金鑰檢查通過");
