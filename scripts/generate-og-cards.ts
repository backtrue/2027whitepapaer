import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { levelTitle, roles } from "../src/roles";

const root = path.resolve(import.meta.dirname, "..");
const font =
  "WenQuanYi Micro Hei, Droid Sans Fallback, Noto Sans CJK TC, sans-serif";

/** 依字數換行。標點留在上一行，避免下一行以逗號開頭。 */
function wrap(text: string, size: number): string[] {
  const lines: string[] = [];
  let rest = text;
  while (rest.length > size) {
    let cut = size;
    const window = rest.slice(0, size + 1);
    const mark = Math.max(window.lastIndexOf("，"), window.lastIndexOf("。"));
    if (mark >= size - 8) cut = mark + 1;
    else if ("，。".includes(rest[cut] ?? "")) cut += 1;
    lines.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest) lines.push(rest);
  return lines;
}

/** 把文字編成 SVG。座標用數字，內容先跳脫。 */
function text(
  value: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  weight = 500,
): string {
  const safe = value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return `<text x="${x}" y="${y}" fill="${fill}" font-family="${font}" font-size="${size}" font-weight="${weight}">${safe}</text>`;
}

function svgDocument(width: number, height: number, body: string): Buffer {
  return Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#F8FBFA"/>
      ${body}
    </svg>`,
  );
}

async function portrait(code: string, size: number): Promise<Buffer> {
  return sharp(path.join(root, "design/roles-v1/portraits", `${code}.webp`))
    .resize(size, size, { fit: "contain", background: "#F4F7F4" })
    .png()
    .toBuffer();
}

async function landscape(role: (typeof roles)[number]): Promise<Buffer> {
  const lines = wrap(role.summary, 22);
  const summary = lines
    .map((line, index) => text(line, 72, 360 + index * 40, 26, "#273849"))
    .join("");
  const svg = svgDocument(
    1200,
    630,
    `<rect x="0" y="0" width="18" height="630" fill="#255C57"/>
     ${text("2027 行銷人戰力測驗", 72, 86, 28, "#255C57", 600)}
     ${text(role.name, 72, 168, 64, "#273849", 700)}
     ${text(`${levelTitle(role.M)} × ${levelTitle(role.A)}`, 72, 230, 28, "#52626A")}
     ${summary}
     ${text("結果為初步測驗定位", 72, 548, 22, "#255C57", 600)}
     ${text(`quiz.thinkwithblack.com/share/${role.code}`, 72, 590, 22, "#255C57")}`,
  );
  const base = await sharp(svg).png().toBuffer();
  const photo = await portrait(role.code, 420);
  return sharp(base)
    .composite([{ input: photo, left: 730, top: 105 }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function story(role: (typeof roles)[number]): Promise<Buffer> {
  const lines = wrap(role.summary, 18);
  const summary = lines
    .map((line, index) => text(line, 80, 980 + index * 48, 32, "#273849"))
    .join("");
  const svg = svgDocument(
    1080,
    1350,
    `<rect x="0" y="0" width="1080" height="18" fill="#255C57"/>
     ${text("2027 行銷人戰力測驗", 80, 860, 32, "#255C57", 600)}
     ${text(role.name, 80, 930, 64, "#273849", 700)}
     ${summary}
     ${text(`${levelTitle(role.M)} × ${levelTitle(role.A)}`, 80, 1220, 30, "#52626A")}
     ${text("結果為初步測驗定位", 80, 1275, 26, "#255C57", 600)}
     ${text(`quiz.thinkwithblack.com/share/${role.code}`, 80, 1320, 24, "#255C57")}`,
  );
  const base = await sharp(svg).png().toBuffer();
  const photo = await portrait(role.code, 640);
  return sharp(base)
    .composite([{ input: photo, left: 220, top: 80 }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function homeCard(): Promise<Buffer> {
  const svg = svgDocument(
    1200,
    630,
    `<rect x="0" y="0" width="18" height="630" fill="#255C57"/>
     <circle cx="980" cy="160" r="220" fill="#E1EFEB"/>
     ${text("2027", 72, 150, 36, "#255C57", 600)}
     ${text("行銷人戰力測驗", 72, 240, 68, "#273849", 700)}
     ${text("行銷雙軸配置法", 72, 330, 40, "#255C57", 600)}
     ${text("從行銷專業到 AI 工作能力", 72, 410, 32, "#273849")}
     ${text("匿名作答，預計 5 到 8 分鐘", 72, 470, 28, "#52626A")}
     ${text("20 個行銷角色", 72, 540, 28, "#52626A")}
     ${text("quiz.thinkwithblack.com", 72, 590, 24, "#255C57")}`,
  );
  return sharp(svg).png({ compressionLevel: 9 }).toBuffer();
}

const cards = path.join(root, "public/cards");
const og = path.join(root, "public/og");
await mkdir(cards, { recursive: true });
await mkdir(og, { recursive: true });
await writeFile(path.join(og, "quiz.png"), await homeCard());
for (const role of roles) {
  await writeFile(path.join(cards, `${role.code}.png`), await landscape(role));
  await writeFile(
    path.join(cards, `${role.code}-story.png`),
    await story(role),
  );
}
console.log(`已產出首頁預覽與 ${roles.length} 個角色的兩種圖卡`);
