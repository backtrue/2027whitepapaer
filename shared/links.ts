/** 測驗站對外網址。本機預覽改用當下的來源，正式與 workers.dev 都指向這個網址。 */
export const QUIZ_ORIGIN = "https://quiz.thinkwithblack.com";

/** 白皮書領取頁。連結只帶管道參數與角色代碼，不帶作答或個人資料。 */
export const WHITEPAPER_ORIGIN = "https://whitepaper.thinkwithblack.com/";

export const FRAMEWORK_LINE =
  "測驗使用邱煜庭（小黑老師）提出的行銷雙軸配置法，與《2027 行銷人才職能白皮書》同一套雙軸。";

export const WHITEPAPER_BUTTON = "領取《2027 行銷人才職能白皮書》";

export const ROLE_WHITEPAPER_LINK = "這個角色在白皮書裡怎麼配置";

const ROLE_CODE = /^M[0-4]A[1-4]$/;

/**
 * 依請求網址決定公開連結要用的來源。
 * 本機開發沿用 localhost，其餘一律用測驗站正式網址，避免分享到暫時網域。
 */
export function publicOrigin(requestUrl: string): string {
  const url = new URL(requestUrl);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1")
    return url.origin;
  return QUIZ_ORIGIN;
}

/** 角色代碼是否為 M0A1 到 M4A4 的 20 個組合之一。 */
export function isRoleCode(code: string): boolean {
  return ROLE_CODE.test(code);
}

/** 把角色代碼拆成 M 與 A。代碼不合法時回傳 null。 */
export function roleAxes(code: string): { M: string; A: string } | null {
  if (!isRoleCode(code)) return null;
  return { M: code.slice(0, 2), A: code.slice(2) };
}

/**
 * 白皮書連結。campaign 區分入口，content 只放入口名稱或角色代碼。
 */
export function whitepaperUrl(campaign: string, content?: string): string {
  const url = new URL(WHITEPAPER_ORIGIN);
  url.searchParams.set("utm_source", "quiz");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", campaign);
  if (content) url.searchParams.set("utm_content", content);
  return url.href;
}

/** 分享落地頁回到測驗首頁的連結，只帶角色代碼。 */
export function shareStartPath(code?: string): string {
  const params = new URLSearchParams({
    utm_source: "share",
    utm_medium: "referral",
    utm_campaign: "start",
  });
  if (code && isRoleCode(code)) params.set("utm_content", code);
  return `/?${params.toString()}`;
}

/** 20 個角色的分享路徑，例如 /share/M3A1。 */
export function roleSharePath(code: string): string {
  return `/share/${code}`;
}

/** 分享落地頁，含舊的 /share 與各角色的 /share/M3A1。 */
export function isSharePath(pathname: string): boolean {
  return pathname === "/share" || pathname.startsWith("/share/");
}

/** 橫式連結預覽圖。 */
export function roleCardPath(code: string): string {
  return `/cards/${code}.png`;
}

/** 直式貼文圖。 */
export function roleStoryCardPath(code: string): string {
  return `/cards/${code}-story.png`;
}

export const QUIZ_OG_IMAGE = "/og/quiz.png";
