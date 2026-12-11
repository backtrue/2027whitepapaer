import { publicOrigin } from "../shared/links";
import {
  documentForPath,
  renderDocument,
  robotsTxt,
  sitemapXml,
} from "../shared/documents";

const FALLBACK_SHELL = `<!doctype html>
<html lang="zh-Hant-TW">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body><div id="root"></div></body>
</html>`;

/**
 * 讀取建置後的 HTML 殼。沒有靜態資源時改用最小殼，讓預先渲染的文字仍然存在。
 */
async function loadShell(
  assets: Fetcher | undefined,
  origin: string,
): Promise<string> {
  if (!assets) return FALLBACK_SHELL;
  const response = await assets.fetch(
    new Request(new URL("/index.html", origin)),
  );
  if (!response.ok) return FALLBACK_SHELL;
  return response.text();
}

function bodyResponse(
  body: string,
  contentType: string,
  method: string,
): Response {
  return new Response(method === "HEAD" ? null : body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}

/**
 * 公開文件、robots.txt 與 sitemap.xml。
 * 其他路徑回傳 null，交給原本的 API 或前端應用。
 */
export async function publicSiteResponse(
  request: Request,
  assets?: Fetcher,
): Promise<Response | null> {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  const origin = publicOrigin(request.url);
  if (url.pathname === "/robots.txt")
    return bodyResponse(
      robotsTxt(origin),
      "text/plain; charset=utf-8",
      request.method,
    );
  if (url.pathname === "/sitemap.xml")
    return bodyResponse(
      sitemapXml(origin),
      "application/xml; charset=utf-8",
      request.method,
    );
  const doc = documentForPath(url.pathname, request.url);
  if (!doc) return null;
  const shell = await loadShell(assets, url.origin);
  return bodyResponse(
    renderDocument(shell, doc),
    "text/html; charset=utf-8",
    request.method,
  );
}
