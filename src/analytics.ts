import { isTrackedPath, trackingConfig } from "../shared/tracking";

export type ConsentChoice = "accepted" | "rejected";

type Gtag = (...args: unknown[]) => void;
type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  push?: Fbq;
  loaded?: boolean;
  version?: string;
};

interface TrackingWindow extends Window {
  dataLayer?: unknown[];
  gtag?: Gtag;
  fbq?: Fbq;
  _fbq?: Fbq;
}

let scriptsReady = false;
let trackingEnabled = false;

/** 測試恢復初始狀態。正式頁面不會呼叫。 */
export function resetTrackingState() {
  scriptsReady = false;
  trackingEnabled = false;
}

/** 讀取這個瀏覽器已儲存的 Cookie 選擇。沒有選擇時回傳 null。 */
export function readConsent(): ConsentChoice | null {
  try {
    const value = localStorage.getItem(trackingConfig.consentStorageKey);
    return value === "accepted" || value === "rejected" ? value : null;
  } catch {
    return null;
  }
}

/** 記住接受或拒絕。只存在這個瀏覽器，不寫進研究資料。 */
export function storeConsent(choice: ConsentChoice) {
  try {
    localStorage.setItem(trackingConfig.consentStorageKey, choice);
  } catch {
    /* 無法儲存時，這次瀏覽仍依按鈕決定 */
  }
}

function trackingWindow(): TrackingWindow {
  return window as TrackingWindow;
}

function disableKey(): string {
  return `ga-disable-${trackingConfig.gaMeasurementId}`;
}

function loadScript(id: string, src: string) {
  if (document.getElementById(id)) return;
  const script = document.createElement("script");
  script.id = id;
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

function clearTrackingCookies() {
  const names = [
    "_ga",
    `_ga_${trackingConfig.gaMeasurementId.slice(2)}`,
    "_fbp",
    "_fbc",
  ];
  const scopes = [
    "Path=/; SameSite=Lax; Secure",
    `Path=/; Domain=${location.hostname}; SameSite=Lax; Secure`,
    "Path=/; Domain=.thinkwithblack.com; SameSite=Lax; Secure",
  ];
  for (const name of names)
    for (const scope of scopes)
      document.cookie = `${name}=; Max-Age=0; ${scope}`;
}

function setGaDisabled(disabled: boolean) {
  Reflect.set(window, disableKey(), disabled);
}

function denyTracking(clearCookies: boolean) {
  const view = trackingWindow();
  trackingEnabled = false;
  setGaDisabled(true);
  view.gtag?.("consent", "update", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  view.fbq?.("consent", "revoke");
  if (clearCookies) clearTrackingCookies();
}

function allowTracking(path: string) {
  const view = trackingWindow();
  trackingEnabled = true;
  setGaDisabled(false);
  ensureScripts();
  view.gtag?.("consent", "update", {
    analytics_storage: "granted",
    ad_storage: "granted",
    ad_user_data: "granted",
    ad_personalization: "granted",
  });
  view.fbq?.("consent", "grant");
  trackPageView(path);
}

/**
 * 依選擇決定要不要載入衡量工具。
 * 後台與分享頁不初始化、也不送頁面事件；拒絕時會清掉衡量 Cookie。
 */
export function applyConsent(path: string, choice: ConsentChoice | null) {
  if (!isTrackedPath(path)) {
    if (choice === "rejected") denyTracking(true);
    return;
  }
  if (choice === "accepted") allowTracking(path);
  else denyTracking(choice === "rejected");
}

function ensureScripts() {
  if (scriptsReady) return;
  scriptsReady = true;
  const view = trackingWindow();
  view.dataLayer = view.dataLayer ?? [];
  view.gtag = function gtag() {
    view.dataLayer?.push(arguments);
  };
  view.gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  view.gtag("js", new Date());
  view.gtag("config", trackingConfig.gaMeasurementId, {
    send_page_view: false,
    page_location: location.origin + location.pathname,
    page_referrer: "",
  });
  loadScript(
    "quiz-ga-sdk",
    `https://www.googletagmanager.com/gtag/js?id=${trackingConfig.gaMeasurementId}`,
  );
  if (!view.fbq) {
    const queue = function fbq(this: Fbq, ...args: unknown[]) {
      if (queue.callMethod) queue.callMethod(...args);
      else queue.queue?.push(args);
    } as Fbq;
    queue.queue = [];
    queue.push = queue;
    queue.loaded = true;
    queue.version = "2.0";
    view.fbq = queue;
    view._fbq = queue;
  }
  view.fbq("set", "autoConfig", false, trackingConfig.metaPixelId);
  view.fbq("init", trackingConfig.metaPixelId);
  loadScript("quiz-meta-sdk", "https://connect.facebook.net/en_US/fbevents.js");
}

/** 送出一次頁面瀏覽。只含網址路徑與標題，不含作答或個人資料。 */
export function trackPageView(path: string) {
  if (!trackingEnabled || !isTrackedPath(path)) return;
  const view = trackingWindow();
  view.gtag?.("event", "page_view", {
    page_location: location.origin + path,
    page_title: document.title,
    page_referrer: "",
    send_to: trackingConfig.gaMeasurementId,
  });
  view.fbq?.("trackSingle", trackingConfig.metaPixelId, "PageView");
}
