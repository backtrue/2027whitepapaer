import { getRole, levelTitle, roles } from "../src/roles";
import {
  FRAMEWORK_LINE,
  QUIZ_OG_IMAGE,
  isRoleCode,
  publicOrigin,
  roleAxes,
  roleCardPath,
  roleSharePath,
  whitepaperUrl,
} from "./links";

const PERSON_ID = "https://thinkwithblack.com/#yuting-chiu";

/** 搜尋引擎讀到的單一公開頁。 */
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

/** 把文字放進 HTML 屬性或內文。 */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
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
    url: "https://whitepaper.thinkwithblack.com/",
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
      description: "以行銷專業與 AI 工作能力兩個面向，配置 20 個行銷角色",
    },
  };
}

function term(origin: string, code: string) {
  const role = getRole(code);
  if (!role) return null;
  return {
    "@type": "DefinedTerm",
    name: role.name,
    termCode: role.code,
    description: role.summary,
    url: `${origin}/roles/${role.code}`,
    inDefinedTermSet: "行銷雙軸配置法",
  };
}

function termSet(origin: string) {
  return {
    "@type": "DefinedTermSet",
    name: "行銷雙軸配置法",
    description:
      "邱煜庭（小黑老師）提出的雙軸框架，以行銷專業（M）與 AI 工作能力（A）描述 20 個行銷角色",
    author: { "@id": PERSON_ID },
    publisher: {
      "@type": "Organization",
      name: "ThinkWithBlack",
      url: "https://thinkwithblack.com/",
    },
    hasDefinedTerm: roles.map((role) => ({
      "@type": "DefinedTerm",
      name: role.name,
      termCode: role.code,
      description: role.summary,
      url: `${origin}/roles/${role.code}`,
    })),
  };
}

function graph(origin: string, extra: unknown[], includeSet = false) {
  return [
    {
      "@context": "https://schema.org",
      "@graph": [
        person(),
        report(),
        ...(includeSet ? [termSet(origin)] : []),
        ...extra,
      ],
    },
  ];
}

function page(input: PublicDocument): PublicDocument {
  return input;
}

function normalize(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/"))
    return pathname.slice(0, -1);
  return pathname;
}

/**
 * 依路徑產生給爬蟲與連結預覽使用的頁面。
 * 作答頁、個人結果與後台不在這裡，那些路徑維持前端應用。
 */
export function documentForPath(
  pathname: string,
  requestUrl: string,
): PublicDocument | null {
  const origin = publicOrigin(requestUrl);
  const path = normalize(pathname);
  if (path === "/") return homeDocument(origin);
  if (path === "/roles") return rolesDocument(origin);
  if (path === "/research") return researchDocument(origin);
  if (path === "/share") return shareFallback(origin);
  const rolePage = path.match(/^\/roles\/(M[0-4]A[1-4])$/);
  if (rolePage) return roleDocument(origin, rolePage[1]);
  if (path.startsWith("/roles/")) return missingRole(origin);
  const sharePage = path.match(/^\/share\/(M[0-4]A[1-4])$/);
  if (sharePage) return shareDocument(origin, sharePage[1]);
  if (path.startsWith("/share/")) return shareFallback(origin);
  return null;
}

function homeDocument(origin: string): PublicDocument {
  const names = roles
    .map(
      (role) =>
        `<li>${escapeHtml(role.name)}（${escapeHtml(role.M)} × ${escapeHtml(role.A)}）</li>`,
    )
    .join("");
  return page({
    title: "2027 行銷人戰力測驗",
    description:
      "從行銷專業到 AI 工作能力，透過行銷雙軸配置法看見自己的成長方向。匿名作答，探索 20 個行銷角色。",
    canonical: `${origin}/`,
    image: `${origin}${QUIZ_OG_IMAGE}`,
    imageAlt: "2027 行銷人戰力測驗，行銷雙軸配置法",
    robots: "index, follow",
    jsonLd: graph(origin, [], true),
    html: `<main>
      <p>2027 行銷人的下一步</p>
      <h1>你的行銷實力，下一步走向哪裡？</h1>
      <p>從行銷專業到 AI 工作能力，透過雙軸測驗，看見自己的成長方向。</p>
      <p>預計 5 到 8 分鐘。匿名作答。</p>
      <h2>先認識 20 個行銷角色</h2>
      <ul>${names}</ul>
      <h2>讓每一份作答，累積研究的線索</h2>
      <p>${escapeHtml(FRAMEWORK_LINE)}</p>
      <p>作者邱煜庭（小黑老師），ThinkWithBlack。</p>
      <p><a href="${escapeHtml(whitepaperUrl("home", "home"))}">看白皮書</a></p>
    </main>`,
  });
}

function rolesDocument(origin: string): PublicDocument {
  const items = roles
    .map(
      (role) =>
        `<li><a href="/roles/${escapeHtml(role.code)}">${escapeHtml(role.name)}</a>（${escapeHtml(role.M)} × ${escapeHtml(role.A)}）${escapeHtml(role.summary)}</li>`,
    )
    .join("");
  return page({
    title: "行銷角色圖鑑｜2027 行銷人戰力測驗",
    description:
      "行銷雙軸配置法的 20 個行銷角色。每個角色都有行銷專業與 AI 工作能力的位置。",
    canonical: `${origin}/roles`,
    image: `${origin}${QUIZ_OG_IMAGE}`,
    imageAlt: "20 個行銷角色圖鑑",
    robots: "index, follow",
    jsonLd: graph(origin, [], true),
    html: `<main>
      <h1>行銷角色圖鑑</h1>
      <p>20 種雙軸組合，各自有不同的工作重點。框架為邱煜庭（小黑老師）提出的行銷雙軸配置法。</p>
      <ul>${items}</ul>
      <p><a href="${escapeHtml(whitepaperUrl("roles", "roles"))}">看白皮書</a></p>
    </main>`,
  });
}

function roleDocument(origin: string, code: string): PublicDocument {
  const role = getRole(code);
  if (!role) return missingRole(origin);
  const one = term(origin, code);
  return page({
    title: `${role.name}（${role.code}）｜行銷角色圖鑑`,
    description: role.summary,
    canonical: `${origin}/roles/${role.code}`,
    image: `${origin}${roleCardPath(role.code)}`,
    imageAlt: `${role.name}，${role.M} × ${role.A}`,
    robots: "index, follow",
    jsonLd: graph(origin, one ? [one] : []),
    html: `<main>
      <h1>${escapeHtml(role.name)}</h1>
      <p>${escapeHtml(role.M)} × ${escapeHtml(role.A)}</p>
      <p>${escapeHtml(levelTitle(role.M))} × ${escapeHtml(levelTitle(role.A))}</p>
      <p>${escapeHtml(role.summary)}</p>
      <p>這個角色出自邱煜庭（小黑老師）的行銷雙軸配置法。</p>
      <p><a href="${escapeHtml(whitepaperUrl("roles", role.code))}">這個角色在白皮書裡怎麼配置</a></p>
      <p><a href="/">做測驗</a></p>
    </main>`,
  });
}

function missingRole(origin: string): PublicDocument {
  return page({
    title: "選擇角色｜行銷角色圖鑑",
    description: "請從 20 個行銷角色圖鑑選擇一個角色。",
    canonical: `${origin}/roles`,
    image: `${origin}${QUIZ_OG_IMAGE}`,
    imageAlt: "行銷角色圖鑑",
    robots: "noindex, nofollow",
    jsonLd: [],
    html: `<main><h1>請從角色圖鑑選擇一個角色</h1><p>角色代碼範圍為 M0A1 至 M4A4。</p></main>`,
  });
}

function researchDocument(origin: string): PublicDocument {
  return page({
    title: "關於這份測驗｜2027 行銷人戰力測驗",
    description:
      "匿名測驗說明。作答不收集姓名、Email 或 IP。框架為行銷雙軸配置法。",
    canonical: `${origin}/research`,
    image: `${origin}${QUIZ_OG_IMAGE}`,
    imageAlt: "2027 行銷人戰力測驗",
    robots: "index, follow",
    jsonLd: graph(origin, [], true),
    html: `<main>
      <h1>關於這份測驗</h1>
      <p>「2027 行銷人戰力測驗」透過行銷專業與 AI 工作能力兩個面向，探索不同的角色與成長方向。</p>
      <p>${escapeHtml(FRAMEWORK_LINE)}</p>
      <h2>匿名測試資料告知</h2>
      <p>每份紀錄使用隨機編號。姓名、Email、IP 與裝置指紋均在研究資料保存範圍之外。</p>
      <p>作者邱煜庭（小黑老師），ThinkWithBlack。</p>
    </main>`,
  });
}

function shareDocument(origin: string, code: string): PublicDocument {
  const role = getRole(code);
  const axes = roleAxes(code);
  if (!role || !axes) return shareFallback(origin);
  return page({
    title: `${role.name}｜2027 行銷人戰力測驗`,
    description: `${role.summary}。結果為初步測驗定位。`,
    canonical: `${origin}${roleSharePath(role.code)}`,
    image: `${origin}${roleCardPath(role.code)}`,
    imageAlt: `${role.name}，${levelTitle(role.M)} × ${levelTitle(role.A)}`,
    robots: "index, follow",
    jsonLd: graph(origin, [
      {
        "@type": "DefinedTerm",
        name: role.name,
        termCode: role.code,
        description: role.summary,
        url: `${origin}/roles/${role.code}`,
        inDefinedTermSet: "行銷雙軸配置法",
      },
    ]),
    html: `<main>
      <h1>${escapeHtml(role.name)}</h1>
      <p>${escapeHtml(levelTitle(axes.M))} × ${escapeHtml(levelTitle(axes.A))}</p>
      <p>${escapeHtml(role.summary)}</p>
      <p>結果為初步測驗定位。</p>
      <p>這個角色出自邱煜庭（小黑老師）的行銷雙軸配置法。</p>
      <p><a href="/?utm_source=share&amp;utm_medium=referral&amp;utm_campaign=start&amp;utm_content=${escapeHtml(role.code)}">我也來測</a></p>
    </main>`,
  });
}

function shareFallback(origin: string): PublicDocument {
  return page({
    title: "分享結果｜2027 行銷人戰力測驗",
    description: "從行銷專業與 AI 工作能力，看見不同的協作特色。",
    canonical: `${origin}/share`,
    image: `${origin}${QUIZ_OG_IMAGE}`,
    imageAlt: "2027 行銷人戰力測驗",
    robots: "noindex, nofollow",
    jsonLd: [],
    html: `<main>
      <h1>行銷戰力探索</h1>
      <p>這個分享連結需要完整的雙軸定位。</p>
      <p><a href="/?utm_source=share&amp;utm_medium=referral&amp;utm_campaign=start">我也來測</a></p>
    </main>`,
  });
}

/** 研究後台、作答中與個人結果頁不交給搜尋。 */
export function shouldNoindex(pathname: string): boolean {
  const path = normalize(pathname);
  if (
    path.startsWith("/api") ||
    path === "/admin" ||
    path === "/result" ||
    path === "/quiz"
  )
    return true;
  if (path.startsWith("/roles/") && !isRoleCode(path.slice("/roles/".length)))
    return true;
  if (path === "/share") return true;
  if (path.startsWith("/share/") && !isRoleCode(path.slice("/share/".length)))
    return true;
  return false;
}

/** 公開頁 robots.txt。允許一般搜尋與 AI 檢索，並排除後台與個人頁。 */
export function robotsTxt(origin: string): string {
  return `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /result
Disallow: /quiz

Sitemap: ${origin}/sitemap.xml
`;
}

/** 公開頁清單。不含研究後台、作答頁與個人結果頁。 */
export function sitemapXml(origin: string): string {
  const paths = [
    "/",
    "/roles",
    "/research",
    ...roles.map((role) => `/roles/${role.code}`),
  ];
  const body = paths
    .map((path) => `  <url><loc>${escapeHtml(`${origin}${path}`)}</loc></url>`)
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
