import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import worker, { type Env } from "../worker/index";
import { quizLink } from "../src/content";

const env = {
  APP_ENV: "production",
  SITE_URL: "https://whitepaper.thinkwithblack.com",
  PDF_VERSION: "v0.2",
} as Env;

async function html(path: string, assets?: Fetcher) {
  const response = await worker.fetch(new Request(`https://whitepaper.test${path}`), {
    ...env,
    ASSETS: assets,
  });
  return { response, text: await response.text() };
}

it("首頁原始 HTML 含作者、框架、預覽圖與測驗導流", async () => {
  const { response, text } = await html("/");
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("text/html");
  expect(response.headers.get("x-robots-tag")).toBeNull();
  expect(text).toContain("行銷雙軸配置法");
  expect(text).toContain("邱煜庭");
  expect(text).toContain("ThinkWithBlack");
  expect(text).toContain("og:image");
  expect(text).toContain("https://whitepaper.thinkwithblack.com/og/whitepaper.png");
  expect(text).toContain("twitter:card");
  expect(text).toContain("application/ld+json");
  expect(text).toContain("utm_source=whitepaper");
  expect(text).toContain("utm_medium=referral");
  expect(text).not.toContain("審閱版");
  const script = response
    .headers.get("content-security-policy")!
    .split(";")
    .find((part) => part.trim().startsWith("script-src"))!;
  expect(script).toContain("sha256-");
  expect(script).toContain("https://www.googletagmanager.com");
  expect(script).not.toContain("unsafe-inline");
});

it("章節頁保留主要論述，並從靜態資源根路徑讀取 HTML 殼", async () => {
  const assets = {
    async fetch(input: RequestInfo | URL) {
      const url = new URL(
        typeof input === "string" || input instanceof URL ? input : input.url,
      );
      if (url.pathname === "/index.html")
        return Response.redirect(`${url.origin}/`, 307);
      if (url.pathname === "/")
        return new Response(
          `<!doctype html><html><head><title>old</title></head><body><div id="root"></div><script type="module" src="/assets/app.js"></script></body></html>`,
          { headers: { "content-type": "text/html; charset=utf-8" } },
        );
      return new Response("missing", { status: 404 });
    },
  } as Fetcher;
  const { text } = await html("/read/chapter-1", assets);
  expect(text).toContain("行銷人才的價值，從他負責改善哪一段生意開始");
  expect(text).toContain('src="/assets/app.js"');
  expect(text).toContain("行銷雙軸配置法");
  expect(text).not.toContain("審閱版");
});

it("robots 與 sitemap 是獨立文件，不回首頁", async () => {
  const robots = await html("/robots.txt");
  expect(robots.response.headers.get("content-type")).toContain("text/plain");
  expect(robots.text).toContain("Disallow: /api/");
  expect(robots.text).toContain(
    "Sitemap: https://whitepaper.thinkwithblack.com/sitemap.xml",
  );
  expect(robots.text).not.toContain("<html");
  const sitemap = await html("/sitemap.xml");
  expect(sitemap.response.headers.get("content-type")).toContain("xml");
  expect(sitemap.text).toContain(
    "https://whitepaper.thinkwithblack.com/read/chapter-1",
  );
  expect(sitemap.text).toContain("https://whitepaper.thinkwithblack.com/privacy");
  expect(sitemap.text).not.toContain("/api/");
  expect(sitemap.text).not.toContain(".pdf");
});

it("領取狀態與未知頁維持不索引，郵件領取欄位沒有改", async () => {
  const status = await worker.fetch(
    new Request("https://whitepaper.test/api/status"),
    env,
  );
  expect(status.headers.get("x-robots-tag")).toContain("noindex");
  expect(await status.json()).toEqual({
    available: false,
    version: "v0.2",
    edition: "審閱版",
  });
  const missing = await html("/no-such-page");
  expect(missing.response.status).toBe(404);
  expect(missing.response.headers.get("x-robots-tag")).toContain("noindex");
});

it("畫面上的審閱版標示已移除，測驗連結帶導流參數", () => {
  for (const file of ["../src/App.tsx", "../src/ChapterPreview.tsx"]) {
    expect(readFileSync(new URL(file, import.meta.url), "utf8")).not.toContain(
      "v0.2 審閱版",
    );
  }
  const link = new URL(quizLink("roles/M3A1", "role"));
  expect(link.origin + link.pathname).toBe(
    "https://quiz.thinkwithblack.com/roles/M3A1",
  );
  expect(link.searchParams.get("utm_source")).toBe("whitepaper");
  expect(link.searchParams.get("utm_medium")).toBe("referral");
  expect(link.searchParams.get("utm_campaign")).toBe("role");
  expect(link.searchParams.get("utm_content")).toBe("roles-M3A1");
  const image = readFileSync(
    new URL("../public/og/whitepaper.png", import.meta.url),
  );
  expect(image.readUInt32BE(16)).toBe(1200);
  expect(image.readUInt32BE(20)).toBe(630);
});
