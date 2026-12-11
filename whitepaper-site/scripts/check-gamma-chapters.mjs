import fs from "node:fs";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const read = (name) => JSON.parse(fs.readFileSync(root + name, "utf8"));
const previews = read("content/chapter-previews.json");
const requests = read("design/gamma-chapters/requests.json");
const report = [];
for (const preview of previews) {
  const cards = read(`evidence/gamma-chapters/${preview.id}-cards-final.json`);
  const request = requests.find((r) => r.id === preview.id);
  assert.equal(cards.length, 10, preview.id + " 卡片數量");
  const before = read(`evidence/gamma-chapters/${preview.id}-outline-before.json`);
  const beforeCards = before.pages.find((p) => p.pageId === preview.gammaId).cards.filter((c) => !c.hidden);
  assert.deepEqual(cards.map((c) => c.id), beforeCards.map((c) => c.cardId), preview.id + " 頁序與卡片 ID");
  for (const figure of request.figuresForCards)
    assert.deepEqual(cards[figure.card - 1].images, [figure.url], preview.id + " 原圖引用");
  assert(cards[9].links.includes("https://whitepaper.thinkwithblack.com/#download"), preview.id + " 領取入口");
  assert(cards.some((c) => c.text.includes("邱煜庭") && c.text.includes("ThinkWithBlack")), preview.id + " 作者");
  for (const card of cards)
    assert(!/【待補|TODO|placeholder|XXX|turn\d+(?:search|view)/i.test(card.text), preview.id + " 對外文字");
  report.push({ chapter: preview.id, gammaUrl: preview.gammaUrl, cards: cards.length, sourceFigures: request.figuresForCards.length, cta: true });
}
assert.equal(new Set(previews.map((p) => p.gammaId)).size, 8);
console.log(JSON.stringify({ chapters: report, totalCards: report.reduce((n, c) => n + c.cards, 0), totalSourceFigures: report.reduce((n, c) => n + c.sourceFigures, 0) }, null, 2));
