import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
const root = fileURLToPath(new URL("../", import.meta.url));
const data = JSON.parse(readFileSync(root + "content/whitepaper.json", "utf8"));
const source = readFileSync(root + "content/source-text.txt", "utf8");
const figures = JSON.parse(readFileSync(root + "content/figures.json", "utf8"));
if (figures.length !== 27) throw Error("清晰圖表數量有差異");
for (const [index, figure] of figures.entries()) {
  if (figure.number !== index + 1) throw Error("圖號順序有差異");
  const expected = `/figures/figure-${String(figure.number).padStart(2, "0")}.svg`;
  if (figure.src !== expected) throw Error("清晰圖表引用有差異");
  const svg = readFileSync(root + "public" + figure.src, "utf8");
  if (createHash("sha256").update(svg).digest("hex") !== figure.sha256)
    throw Error("清晰圖表內容有差異 " + figure.number);
  if (/<(?:image|script|text)\b|(?:href|url)=["'](?:https?:|data:)/i.test(svg))
    throw Error("清晰圖表的向量與自足格式待確認 " + figure.number);
}
let images = 0,
  tables = 0;
function text(blocks) {
  return blocks
    .map((b) => {
      if (b.type === "paragraph")
        return b.runs
          .filter((r) => !r.footnote)
          .map((r) => r.text)
          .join("");
      if (b.type === "image") {
        images++;
        if (
          !existsSync(
            root +
              `public/figures/figure-${String(b.figure).padStart(2, "0")}.svg`,
          )
        )
          throw Error("圖表檔案待補 " + b.figure);
        return "";
      }
      if (b.type === "table") {
        tables++;
        return b.rows.flatMap((row) => row.map((c) => text(c.blocks))).join("");
      }
      throw Error("未知內容類型");
    })
    .join("");
}
const actual =
  data.sections.map((s) => text(s.blocks)).join("") +
  data.footnotes.map((n) => text(n.blocks)).join("");
const normalize = (s) => s.replace(/\s/g, "");
if (normalize(actual) !== normalize(source))
  throw Error("正文文字與來源快照有差異");
if (
  images !== 27 ||
  data.sections.filter((s) => s.id.startsWith("chapter-")).length !== 8
)
  throw Error("章節／圖表數量有差異");
if (!existsSync(root + "public/downloads/2027-marketing-whitepaper-v0.2.pdf"))
  throw Error("PDF 待補");
console.log(
  `全文保留檢查通過：8 章、${images} 張圖、${tables} 個表格、${data.footnotes.length} 則引用註腳`,
);
const summaries = JSON.parse(readFileSync(root + "content/chapter-summaries.json", "utf8"));
const chapterSections = data.sections.filter((s) => s.id.startsWith("chapter-"));
if (summaries.length !== 8) throw Error("研究摘要章節數量有差異");
for (const [index, summary] of summaries.entries()) {
  if (summary.id !== chapterSections[index].id || summary.title !== chapterSections[index].title)
    throw Error("章節與來源對照有差異");
  if (summary.keyPoints.length !== 3 || summary.sections.length !== 3 || !summary.insight || !summary.application)
    throw Error("章節論述、重點與應用待確認：" + summary.id);
  for (const section of summary.sections)
    if (!section.heading || section.paragraphs.length !== 2 || section.paragraphs.some((p) => p.length < 35))
      throw Error("摘要段落內容待確認：" + summary.id);
  if (!summary.diagram.title || !summary.diagram.note || !summary.diagram.sourceFigures.length)
    throw Error("原生圖解與依據待確認：" + summary.id);
  for (const number of summary.diagram.sourceFigures)
    if (!figures.find((f) => f.number === number)) throw Error("原生圖解參照待確認");
  if (summary.diagram.kind !== "matrix" && !summary.diagram.items.length)
    throw Error("圖解內容待確認：" + summary.id);
}
if (/gamma\.app|embedUrl|gammaId/.test(JSON.stringify(summaries))) throw Error("研究摘要引用資料待確認");
const baseline = JSON.parse(readFileSync(root + "evidence/editorial-reader/preservation-baseline.json", "utf8"));
for (const [path, expected] of Object.entries(baseline))
  if (createHash("sha256").update(readFileSync(root + path)).digest("hex") !== expected)
    throw Error("原稿、清晰圖表或 PDF 有差異：" + path);
console.log("八章原生研究摘要、圖解參照及原稿、27 張向量圖、50 頁 PDF 保留檢查通過");
const literature = JSON.parse(readFileSync(root + "content/literature-reviews.json", "utf8"));
const sources = JSON.parse(readFileSync(root + "content/research-sources.json", "utf8"));
if (literature.chapters.length !== 8 || literature.sources.length !== sources.length)
  throw Error("文獻回顧或研究脈絡數量有差異");
const originalChapterSources = [[], [1], [], [2], [3], [4, 5], [6], [7]];
const allCitations = new Set();
for (const [index, chapter] of summaries.entries()) {
  const reviews = literature.chapters.filter((review) => review.id === chapter.id);
  if (reviews.length !== 1) throw Error("文獻回顧與章節對照待確認：" + chapter.id);
  const review = reviews[0];
  const citations = new Set(review.paragraphs.flatMap((paragraph) => paragraph.sources));
  if (!review.topic || review.paragraphs.length < 3 || !citations.size || review.paragraphs.some((p) => p.text.length < 40))
    throw Error("文獻回顧的論述與引用待確認：" + chapter.id);
  for (const number of originalChapterSources[index])
    if (!citations.has(number)) throw Error("原章引用待補：" + chapter.id + " / " + number);
  for (const number of citations) {
    if (!sources.some((source) => source.number === number)) throw Error("文獻編號待確認：" + number);
    allCitations.add(number);
  }
}
for (const source of sources) {
  const contexts = literature.sources.filter((context) => context.number === source.number);
  if (contexts.length !== 1 || !allCitations.has(source.number)) throw Error("原始研究收錄待確認：" + source.number);
  const context = contexts[0];
  if (!context.citation || !context.type || !context.scope || !context.locator)
    throw Error("研究方法、範圍及原文位置待確認：" + source.number);
}
const literatureBaseline = JSON.parse(readFileSync(root + "evidence/literature-review/preservation-baseline.json", "utf8"));
for (const [path, expected] of Object.entries(literatureBaseline))
  if (createHash("sha256").update(readFileSync(root + path)).digest("hex") !== expected)
    throw Error("已核准摘要、研究來源或全文產物有差異：" + path);
console.log("八章文獻回顧、七筆原始研究、引用對照與已核准摘要完整保留檢查通過");
