import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import handler from "../worker/index";
import { documentForPath, renderDocument } from "../shared/documents";
import { App } from "../src/App";
import { roles } from "../src/roles";
import type { Env } from "../worker/index";

const env = {
  APP_ENV: "development",
  ACTIVE_QUIZ_VERSION: "dev-2027-v7",
  DB: {} as D1Database,
  ADMIN_ORIGIN: "https://quiz.thinkwithblack.com",
  ADMIN_SESSION_SECRET: "test-only-admin-token-at-least-32-characters",
} as Env;

function pngSize(file: string) {
  const buf = readFileSync(file);
  expect(buf.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bytes: buf.length,
  };
}

describe("公開頁預先渲染與搜尋檔", () => {
  it("首頁原始 HTML 含框架、作者與 20 個角色", async () => {
    const response = await handler.fetch(
      new Request("https://quiz.thinkwithblack.com/"),
      env,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(response.headers.get("X-Robots-Tag")).toBeNull();
    const html = await response.text();
    expect(html).toContain("行銷雙軸配置法");
    expect(html).toContain("邱煜庭");
    expect(html).toContain("20 個行銷角色");
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:image"');
    expect(html).toContain("twitter:card");
    expect(html).toContain("zh_TW");
    expect(html).toContain("application/ld+json");
    expect(html).toContain("2027 行銷人才職能白皮書");
    for (const role of roles) expect(html).toContain(role.name);
  });

  it("角色分享網址帶該角色的標題與預覽圖", async () => {
    const navigator = await handler.fetch(
      new Request("https://quiz.thinkwithblack.com/share/M3A1"),
      env,
    );
    const buyer = await handler.fetch(
      new Request("https://quiz.thinkwithblack.com/share/M1A2"),
      env,
    );
    const navigatorHtml = await navigator.text();
    const buyerHtml = await buyer.text();
    expect(navigatorHtml).toContain("團隊領航員");
    expect(navigatorHtml).toContain("/cards/M3A1.png");
    expect(navigatorHtml).toContain("我也來測");
    expect(buyerHtml).toContain("投放整合師");
    expect(buyerHtml).toContain("/cards/M1A2.png");
    expect(buyerHtml).not.toContain("團隊領航員");
  });

  it("robots 與 sitemap 是文字檔，且不含後台與個人結果", async () => {
    const robots = await handler.fetch(
      new Request("http://127.0.0.1:4173/robots.txt"),
      env,
    );
    const sitemap = await handler.fetch(
      new Request("http://127.0.0.1:4173/sitemap.xml"),
      env,
    );
    expect(robots.headers.get("content-type")).toContain("text/plain");
    expect(await robots.text()).toContain(
      "Sitemap: http://127.0.0.1:4173/sitemap.xml",
    );
    expect(sitemap.headers.get("content-type")).toContain("application/xml");
    const xml = await sitemap.text();
    expect(xml).toContain("http://127.0.0.1:4173/roles/M3A1");
    expect(xml).toContain("http://127.0.0.1:4173/research");
    expect(xml).not.toContain("/admin");
    expect(xml).not.toContain("/result");
    expect(xml).not.toContain("/quiz");
  });

  it("多行標籤也會換成該頁預覽，並保留前端腳本", () => {
    const shell = `<!doctype html>
<html lang="zh-Hant-TW">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="description"
      content="從行銷專業到 AI 工作能力，透過行銷雙軸配置法看見自己的成長方向。匿名作答，探索 20 個行銷角色。"
    />
    <meta property="og:title" content="2027 行銷人戰力測驗" />
    <title>2027 行銷人戰力測驗</title>
  </head>
  <body><div id="root"></div><script type="module" src="/assets/index-test.js"></script></body>
</html>`;
    const doc = documentForPath(
      "/share/M3A1",
      "https://quiz.thinkwithblack.com/share/M3A1",
    );
    expect(doc).not.toBeNull();
    const html = renderDocument(shell, doc!);
    expect(html.match(/property="og:title"/g)).toHaveLength(1);
    expect(html).toContain('content="團隊領航員｜2027 行銷人戰力測驗"');
    expect(html).toContain("/assets/index-test.js");
    expect(html).not.toContain("匿名作答，探索 20 個行銷角色。");
  });

  it("後台頁沒有研究資料，未登入的管理 API 仍拒絕", async () => {
    const admin = await handler.fetch(
      new Request("https://quiz.thinkwithblack.com/admin"),
      env,
    );
    expect(admin.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    const versions = await handler.fetch(
      new Request("https://quiz.thinkwithblack.com/api/admin/versions"),
      env,
    );
    expect(versions.status).toBe(401);
    const body = await versions.text();
    expect(body).toContain("請先使用 Google 登入");
    expect(body).not.toMatch(/submission_id|payload_hash/);
  });
});

describe("推廣文案與白皮書入口", () => {
  it("首頁拿掉試填說明，並保留時間與後台入口", () => {
    vi.stubGlobal("location", { pathname: "/", hash: "", search: "" });
    vi.stubGlobal("sessionStorage", { getItem: () => null });
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain("預計 5 到 8 分鐘");
    expect(html).not.toContain("試填驗證");
    expect(html).not.toContain("設計目標");
    expect(html).not.toContain("審閱版");
    expect(html).toContain("看白皮書");
    expect(html).toContain("utm_campaign=home");
    expect(html).toContain("研究後台");
    expect(html).toContain("utm_campaign=footer");
    expect(html).toContain("行銷雙軸配置法");
  });
});

describe("分享圖卡", () => {
  it("首頁與 20 個角色都有橫式與直式圖", () => {
    const home = pngSize("public/og/quiz.png");
    expect(home).toMatchObject({ width: 1200, height: 630 });
    expect(home.bytes).toBeLessThan(1_500_000);
    const files = readdirSync("public/cards");
    expect(files.filter((name) => name.endsWith(".png"))).toHaveLength(40);
    for (const role of roles) {
      const wide = pngSize(`public/cards/${role.code}.png`);
      const story = pngSize(`public/cards/${role.code}-story.png`);
      expect(wide).toMatchObject({ width: 1200, height: 630 });
      expect(story).toMatchObject({ width: 1080, height: 1350 });
      expect(wide.bytes).toBeLessThan(1_500_000);
      expect(story.bytes).toBeLessThan(1_500_000);
    }
  });
});
