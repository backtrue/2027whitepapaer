import { chapters, quizLink, researchSources } from "../src/content";

const CANONICAL_ORIGIN = "https://whitepaper.thinkwithblack.com";
const PERSON_ID = "https://thinkwithblack.com/#yuting-chiu";
const OG_PATH = "/og/whitepaper.png";
const HOME_DESCRIPTION =
  "以行銷雙軸配置法看見人才專長，建立互補團隊，讓專業判斷成為可持續使用的組織能力。閱讀邱煜庭（小黑老師）的 2027 行銷人才職能白皮書";

/** 搜尋引擎與連結預覽讀到的單一公開頁。 */
export type PublicDocument = {
  title: string;
  description: string;
  canonical: string;
  image: string;
  imageAlt: string;
  robots: "index, follow" | "noindex, nofollow";
  jsonLd: unknown[];
  html: string;
};

const FALLBACK_SHELL = `<!doctype html>
<html lang="zh-Hant-TW">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body><div id="root"></div></body>
</html>`;

/** 把文字放進 HTML。 */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** 正式網域固定用白皮書網址。本機預覽才沿用請求來源。 */
export function publicOrigin(requestUrl: string): string {
  const url = new URL(requestUrl);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1")
    return url.origin;
  return CANONICAL_ORIGIN;
}

function normalize(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/"))
    return pathname.slice(0, -1);
  return pathname;
}

function readIds(): string[] {
  return [
    "overview",
    ...chapters.map((chapter) => chapter.id),
    "appendix",
    "references",
  ];
}

/** 會放進 sitemap 的公開路徑。 */
export function publicPaths(): string[] {
  return ["/", ...readIds().map((id) => `/read/${id}`), "/privacy"];
}

function person() {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: "邱煜庭",
    alternateName: ["小黑老師", "YuTing Chiu"],
    sameAs: [
      "https://www.youtube.com/@backtrue",
      "https://www.linkedin.com/in/backtrue",
      "https://thinkwithblack.com/",
      "https://aeogeo.thinkwithblack.com/",
    ],
  };
}

function report() {
  return {
    "@type": "Report",
    name: "2027 行銷人才職能白皮書",
    url: `${CANONICAL_ORIGIN}/`,
    inLanguage: "zh-Hant",
    author: { "@id": PERSON_ID },
    publisher: {
      "@type": "Organization",
      name: "ThinkWithBlack",
      url: "https://thinkwithblack.com/",
    },
    about: {
      "@type": "DefinedTerm",
      name: "行銷雙軸配置法",
      description: "以行銷專業與 AI 工作能力兩個面向，配置行銷角色",
    },
  };
}

function termSet() {
  return {
    "@type": "DefinedTermSet",
    name: "行銷雙軸配置法",
    description:
      "邱煜庭（小黑老師）提出的雙軸框架，以行銷專業（M）與 AI 工作能力（A）描述行銷角色",
    author: { "@id": PERSON_ID },
    publisher: {
      "@type": "Organization",
      name: "ThinkWithBlack",
      url: "https://thinkwithblack.com/",
    },
  };
}

function graph(page: Record<string, unknown>) {
  return [
    {
      "@context": "https://schema.org",
      "@graph": [person(), report(), termSet(), page],
    },
  ];
}

function pageDocument(
  origin: string,
  path: string,
  title: string,
  description: string,
  html: string,
  robots: PublicDocument["robots"] = "index, follow",
): PublicDocument {
  return {
    title,
    description,
    canonical: `${origin}${path}`,
    image: `${origin}${OG_PATH}`,
    imageAlt: "2027 行銷人才職能白皮書",
    robots,
    jsonLd: graph({
      "@type": "WebPage",
      url: `${origin}${path}`,
      name: title,
      description,
      inLanguage: "zh-Hant",
      author: { "@id": PERSON_ID },
      isPartOf: {
        "@type": "WebSite",
        name: "2027 行銷人才職能白皮書",
        url: `${origin}/`,
      },
    }),
    html,
  };
}

function homeDocument(origin: string): PublicDocument {
  const list = chapters
    .map(
      (chapter) =>
        `<li><a href="/read/${escapeHtml(chapter.id)}">${escapeHtml(chapter.title)}</a>：${escapeHtml(chapter.description)}</li>`,
    )
    .join("");
  return pageDocument(
    origin,
    "/",
    "2027 行銷人才職能白皮書｜小黑老師 ThinkWithBlack",
    HOME_DESCRIPTION,
    `<main>
      <h1>看見人才專長，配置團隊的下一步</h1>
      <p>從行銷專業到 AI 工作能力，用雙軸找到互補，把經驗留成團隊的方法。</p>
      <p>作者邱煜庭（小黑老師），ThinkWithBlack。《2027 行銷人才職能白皮書》使用行銷雙軸配置法。</p>
      <ol>${list}</ol>
      <p><a href="${escapeHtml(quizLink("", "quiz"))}">體驗行銷人戰力測驗</a></p>
    </main>`,
  );
}

function chapterDocument(
  origin: string,
  chapter: (typeof chapters)[number],
): PublicDocument {
  const points = chapter.keyPoints
    .map((point) => `<li>${escapeHtml(point)}</li>`)
    .join("");
  const sections = chapter.sections
    .map(
      (section) =>
        `<section><h2>${escapeHtml(section.heading)}</h2>${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}</section>`,
    )
    .join("");
  return pageDocument(
    origin,
    `/read/${chapter.id}`,
    `${chapter.title}｜2027 行銷人才職能白皮書`,
    chapter.intro,
    `<article>
      <h1>${escapeHtml(chapter.title)}</h1>
      <p>${escapeHtml(chapter.intro)}</p>
      <p>${escapeHtml(chapter.insight)}</p>
      <ul>${points}</ul>
      ${sections}
      <p>${escapeHtml(chapter.application)}</p>
      <p>作者邱煜庭（小黑老師），ThinkWithBlack。本頁依《2027 行銷人才職能白皮書》整理，框架為行銷雙軸配置法。</p>
    </article>`,
  );
}

function overviewDocument(origin: string): PublicDocument {
  const list = chapters
    .map(
      (chapter) =>
        `<li><a href="/read/${escapeHtml(chapter.id)}">${escapeHtml(chapter.title)}</a>：${escapeHtml(chapter.description)}</li>`,
    )
    .join("");
  return pageDocument(
    origin,
    "/read/overview",
    "八章研究導讀｜2027 行銷人才職能白皮書",
    "從行銷人才的價值、AI 工作能力，到方法資產與組織轉型，八章各自整理核心觀點。",
    `<main>
      <h1>看懂人才專長，讓工作接得起來</h1>
      <p>作者邱煜庭（小黑老師），ThinkWithBlack。八章使用行銷雙軸配置法，收錄於《2027 行銷人才職能白皮書》。</p>
      <ol>${list}</ol>
    </main>`,
  );
}

function appendixDocument(origin: string): PublicDocument {
  return pageDocument(
    origin,
    "/read/appendix",
    "完整 PDF 收錄內容｜2027 行銷人才職能白皮書",
    "完整 PDF 收錄八章論述、圖表、實務案例、計算前提與管理附錄。",
    `<main>
      <h1>把完整論述帶回真實工作</h1>
      <p>作者邱煜庭（小黑老師），ThinkWithBlack。《2027 行銷人才職能白皮書》的完整 PDF 從理解行銷雙軸配置法，延伸到團隊實際應用。</p>
      <section><h2>人才與能力評估</h2><p>人才雙軸、單項能力深度、職缺與能力卡示例，協助企業把工作責任接到能力培養與實際授權。</p></section>
      <section><h2>方法資產與維護</h2><p>方法生命週期、適用範圍、維護責任與紀錄示例，讓原始判斷、整理、測試及持續使用各有依據。</p></section>
      <section><h2>組織轉型與試點</h2><p>五階段管理交付、進入門檻、停止條件，以及每週廣告診斷試點計畫，將方法接進日常營運。</p></section>
      <section><h2>研究與財務前提</h2><p>外部研究範圍、財務推導前提、指標定義與跨產業應用條件，提供閱讀與應用時所需的完整背景。</p></section>
    </main>`,
  );
}

function referencesDocument(origin: string): PublicDocument {
  const list = researchSources
    .map(
      (source) =>
        `<li><a href="${escapeHtml(source.url)}">${escapeHtml(source.title)}</a></li>`,
    )
    .join("");
  return pageDocument(
    origin,
    "/read/references",
    "研究與參考資料｜2027 行銷人才職能白皮書",
    "本白皮書結合作者的行銷顧問與 AI 商業導入實務，以及外部研究。",
    `<main>
      <h1>研究與參考資料</h1>
      <p>作者邱煜庭（小黑老師），ThinkWithBlack。《2027 行銷人才職能白皮書》與行銷雙軸配置法引用下列外部研究。</p>
      <ol>${list}</ol>
    </main>`,
  );
}

function privacyDocument(origin: string): PublicDocument {
  return pageDocument(
    origin,
    "/privacy",
    "資料使用說明｜2027 行銷人才職能白皮書",
    "說明領取白皮書時提供的資料如何使用，以及分析與廣告 Cookie 的選擇。",
    `<main>
      <h1>資料使用說明</h1>
      <p>領取白皮書需要 Email。姓名、公司與職務由你選擇填寫。</p>
      <p>Email 用於寄送這次領取的白皮書與必要的下載服務通知。</p>
      <p>接受分析與廣告 Cookie 後，網站會使用 Google Analytics 與 Meta Pixel 記錄頁面瀏覽。拒絕後仍可閱讀章節及領取白皮書。</p>
      <p>作者邱煜庭（小黑老師），ThinkWithBlack。</p>
    </main>`,
  );
}

function missingRead(origin: string): PublicDocument {
  return pageDocument(
    origin,
    "/read",
    "八章研究導讀｜2027 行銷人才職能白皮書",
    "從八章重點開始閱讀。",
    `<main><h1>從八章重點開始閱讀</h1><p><a href="/read/overview">查看八章研究導讀</a></p></main>`,
    "noindex, nofollow",
  );
}

/**
 * 依路徑產生給爬蟲與連結預覽使用的頁面。
 * 未知路徑回傳 null，交給前端應用。
 */
export function documentForPath(
  pathname: string,
  requestUrl: string,
): PublicDocument | null {
  const origin = publicOrigin(requestUrl);
  const path = normalize(pathname);
  if (path === "/") return homeDocument(origin);
  if (path === "/privacy") return privacyDocument(origin);
  if (!path.startsWith("/read/") && path !== "/read") return null;
  const id = path === "/read" ? "" : path.slice("/read/".length);
  if (id === "overview") return overviewDocument(origin);
  if (id === "appendix") return appendixDocument(origin);
  if (id === "references") return referencesDocument(origin);
  const chapter = chapters.find((item) => item.id === id);
  if (chapter) return chapterDocument(origin, chapter);
  return missingRead(origin);
}

/** 靜態檔不另外標 noindex，避免改到 PDF 與圖檔的既有回應。 */
function isAsset(pathname: string): boolean {
  return (
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/figures/") ||
    pathname.startsWith("/downloads/") ||
    pathname.startsWith("/og/") ||
    pathname === "/favicon.svg"
  );
}

/** API、未知頁與無效章節不交給搜尋。 */
export function shouldNoindex(pathname: string): boolean {
  const path = normalize(pathname);
  if (path.startsWith("/api")) return true;
  if (path === "/robots.txt" || path === "/sitemap.xml") return false;
  if (isAsset(path)) return false;
  const doc = documentForPath(path, CANONICAL_ORIGIN);
  if (!doc) return true;
  return doc.robots.startsWith("noindex");
}

/** 公開頁 robots.txt。允許一般搜尋與 AI 檢索，並排除領取 API。 */
export function robotsTxt(origin: string): string {
  return `User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${origin}/sitemap.xml
`;
}

/** 公開頁清單。不含領取 API 與 PDF 檔。 */
export function sitemapXml(origin: string): string {
  const body = publicPaths()
    .map(
      (path) => `  <url><loc>${escapeHtml(`${origin}${path}`)}</loc></url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

/**
 * 把預先渲染的標題、預覽標籤與內文寫進 Vite 產生的 HTML 殼。
 * 前端啟動後會換掉 #root，爬蟲則直接讀到這份文字。
 */
export function renderDocument(shell: string, doc: PublicDocument): string {
  let html = shell
    .replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<meta\b[^>]*>/gi, (tag) => {
      if (/name=["']description["']/i.test(tag)) return "";
      if (/name=["']robots["']/i.test(tag)) return "";
      if (/property=["']og:/i.test(tag)) return "";
      if (/name=["']twitter:/i.test(tag)) return "";
      return tag;
    })
    .replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, "")
    .replace(
      /<script\s+type=["']application\/ld\+json["']>[\s\S]*?<\/script>/gi,
      "",
    );
  const json = doc.jsonLd
    .map(
      (entry) =>
        `<script type="application/ld+json">${JSON.stringify(entry).replaceAll("<", "\\u003c")}</script>`,
    )
    .join("");
  const head = [
    `<title>${escapeHtml(doc.title)}</title>`,
    `<meta name="description" content="${escapeHtml(doc.description)}" />`,
    `<meta name="robots" content="${doc.robots}" />`,
    `<link rel="canonical" href="${escapeHtml(doc.canonical)}" />`,
    `<meta property="og:title" content="${escapeHtml(doc.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(doc.description)}" />`,
    `<meta property="og:image" content="${escapeHtml(doc.image)}" />`,
    `<meta property="og:image:alt" content="${escapeHtml(doc.imageAlt)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:url" content="${escapeHtml(doc.canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="zh_TW" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(doc.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(doc.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(doc.image)}" />`,
    json,
  ].join("\n");
  html = html.replace(/<\/head>/i, `${head}\n</head>`);
  const root = `<div id="root">${doc.html}</div>`;
  if (/<div id="root">\s*<\/div>/.test(html))
    html = html.replace(/<div id="root">\s*<\/div>/, root);
  else html = html.replace(/<\/body>/i, `${root}</body>`);
  return html;
}

/**
 * 讀取建置後的 HTML 殼。沒有靜態資源時改用最小殼，讓預先渲染的文字仍然存在。
 * 靜態資源預設會把 /index.html 導向 /，而且資源綁定不會跟著走，所以這裡直接讀取 /。
 */
async function loadShell(
  assets: Fetcher | undefined,
  origin: string,
): Promise<string> {
  if (!assets) return FALLBACK_SHELL;
  const response = await assets.fetch(new Request(new URL("/", origin)));
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || (type && !type.includes("html"))) return FALLBACK_SHELL;
  const html = await response.text();
  return html.includes('id="root"') ? html : FALLBACK_SHELL;
}

function bodyResponse(
  body: string,
  contentType: string,
  method: string,
  status = 200,
): Response {
  return new Response(method === "HEAD" ? null : body, {
    status,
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
  // 無效章節與 /read 本身是找不到的頁面，回 404，內容不變。
  return bodyResponse(
    renderDocument(shell, doc),
    "text/html; charset=utf-8",
    request.method,
    doc.robots.startsWith("noindex") ? 404 : 200,
  );
}

/**
 * 靜態資源用 single-page-application 模式，找不到的路徑會回 index.html 且狀態 200。
 * 這裡把這種 HTML 回應改成 404，並補上 noindex；真正的靜態檔與轉址維持原樣。
 */
export async function notFoundStatus(response: Response): Promise<Response> {
  const type = response.headers.get("content-type") ?? "";
  if (response.status !== 200 || !type.includes("text/html")) return response;
  let html = await response.text();
  if (!/<meta\s+name=["']robots["']/i.test(html))
    html = html.replace(/<\/head>/i, '<meta name="robots" content="noindex" />' + String.fromCharCode(10) + '</head>');
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(html, { status: 404, headers });
}
