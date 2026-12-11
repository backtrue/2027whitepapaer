import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { build } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import handler from "../worker/index";
import type { Env } from "../worker/index";

let mf: Miniflare;
let directory: string;

beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "quiz-assets-"));
  await mkdir(path.join(directory, "assets"), { recursive: true });
  await writeFile(
    path.join(directory, "index.html"),
    `<!doctype html>
<html lang="zh-Hant-TW">
  <head>
    <meta charset="UTF-8" />
    <link rel="stylesheet" href="/assets/index-shell.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/assets/index-shell.js"></script>
  </body>
</html>`,
  );
  await writeFile(path.join(directory, "assets", "index-shell.js"), "");
  await writeFile(path.join(directory, "assets", "index-shell.css"), "");
  const bundle = await build({
    entryPoints: ["worker/index.ts"],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    target: "es2022",
  });
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: bundle.outputFiles[0].text,
      compatibilityDate: "2026-12-06",
      assets: {
        directory,
        binding: "ASSETS",
        run_worker_first: true,
        routerConfig: { has_user_worker: true },
        assetConfig: {
          html_handling: "auto-trailing-slash",
          not_found_handling: "single-page-application",
        },
      },
      bindings: {
        APP_ENV: "development",
        ACTIVE_QUIZ_VERSION: "dev-2027-v7",
      },
    }),
  );
});

afterAll(async () => {
  await mf?.dispose();
  if (directory) await rm(directory, { recursive: true, force: true });
});

describe("靜態資源殼", () => {
  it("公開頁使用 / 的 HTML 殼，保留前端腳本與樣式", async () => {
    const home = await mf.dispatchFetch("https://quiz.thinkwithblack.com/");
    const share = await mf.dispatchFetch(
      "https://quiz.thinkwithblack.com/share/M3A1",
    );
    expect(home.status).toBe(200);
    expect(share.status).toBe(200);
    const homeHtml = await home.text();
    const shareHtml = await share.text();
    for (const html of [homeHtml, shareHtml]) {
      expect(html).toContain('src="/assets/index-shell.js"');
      expect(html).toContain('href="/assets/index-shell.css"');
    }
    expect(homeHtml).toContain("行銷雙軸配置法");
    expect(shareHtml).toContain("團隊領航員");
  });

  it("資源綁定把 /index.html 導向 / 時，仍使用含腳本的殼", async () => {
    const shell = `<!doctype html>
<html lang="zh-Hant-TW">
  <head><link rel="stylesheet" href="/assets/app.css" /></head>
  <body><div id="root"></div><script type="module" src="/assets/app.js"></script></body>
</html>`;
    const assets = {
      fetch: async (input: RequestInfo | URL) => {
        const url = new URL(
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.href
              : input.url,
        );
        if (url.pathname === "/index.html")
          return Response.redirect(new URL("/", url.origin).href, 307);
        if (url.pathname === "/")
          return new Response(shell, {
            headers: { "content-type": "text/html; charset=utf-8" },
          });
        return new Response("missing", { status: 404 });
      },
    };
    const response = await handler.fetch(
      new Request("https://quiz.thinkwithblack.com/share/M1A2"),
      {
        APP_ENV: "development",
        ACTIVE_QUIZ_VERSION: "dev-2027-v7",
        DB: {} as D1Database,
        ASSETS: assets as Fetcher,
      } as Env,
    );
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain('src="/assets/app.js"');
    expect(html).toContain('href="/assets/app.css"');
    expect(html).toContain("投放整合師");
  });
});
