export const GA_ID = "G-T2PJR9T5EN";
export const META_ID = "1896556794468089";
export const CONSENT_KEY = "twb-cookie-consent-v1";
/** 只有正常公開頁才追蹤；找不到頁面、/admin 與無效章節都不載入追蹤。 */
const TRACKED_PATHS = new Set([
  "/",
  "/privacy",
  "/read/overview",
  "/read/appendix",
  "/read/references",
  ...Array.from({ length: 8 }, (_, i) => "/read/chapter-" + (i + 1)),
]);
export function isTrackedPath(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (path === "/admin" || path.startsWith("/admin/")) return false;
  return TRACKED_PATHS.has(path);
}

export type ConsentChoice = "accepted" | "rejected" | null;

type PixelQueue = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push?: PixelQueue;
  loaded?: boolean;
  version?: string;
};
type TrackingWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  fbq?: PixelQueue;
  _fbq?: PixelQueue;
};

export function createTracking(win: Window, doc: Document) {
  const w = win as TrackingWindow;
  let initialized = false;
  let pageSent = false;
  w.dataLayer ||= [];
  w.gtag ||= function (..._args: unknown[]) { w.dataLayer!.push(arguments); };
  const ga = (...args: unknown[]) => w.gtag!(...args);
  const meta = (...args: unknown[]) => w.fbq?.(...args);
  const disable = (value: boolean) => {
    (w as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = value;
  };
  ga("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
  disable(true);

  function readChoice(): ConsentChoice {
    try {
      const choice = w.localStorage.getItem(CONSENT_KEY);
      return choice === "accepted" || choice === "rejected" ? choice : null;
    } catch { return null; }
  }
  function load(id: string, src: string) {
    if (doc.getElementById(id)) return;
    const script = doc.createElement("script");
    script.id = id;
    script.async = true;
    script.src = src;
    script.dataset.loadState = "loading";
    script.onload = () => { script.dataset.loadState = "loaded"; };
    script.onerror = () => { script.dataset.loadState = "error"; };
    doc.head.appendChild(script);
  }
  function clearCookies() {
    for (const name of ["_ga", "_ga_T2PJR9T5EN", "_fbp", "_fbc"]) {
      for (const domain of ["", `; Domain=${w.location.hostname}`, "; Domain=thinkwithblack.com", "; Domain=.thinkwithblack.com"]) {
        doc.cookie = `${name}=; Max-Age=0; Path=/${domain}; SameSite=Lax; Secure`;
      }
    }
  }
  function applyChoice(choice: ConsentChoice, persist = false) {
    if (!isTrackedPath(w.location.pathname)) {
      if (persist && choice) {
        try { w.localStorage.setItem(CONSENT_KEY, choice); } catch { /* 本頁沿用目前選擇 */ }
      }
      disable(true);
      return;
    }
    if (persist && choice) {
      try { w.localStorage.setItem(CONSENT_KEY, choice); } catch { /* 本頁沿用目前選擇 */ }
    }
    const allowed = choice === "accepted";
    disable(!allowed);
    const state = allowed ? "granted" : "denied";
    ga("consent", "update", { ad_storage: state, ad_user_data: state, ad_personalization: state, analytics_storage: state });
    if (allowed && !initialized) {
      initialized = true;
      let referrer = "";
      try { const url = new URL(doc.referrer); if (/^https?:$/.test(url.protocol)) referrer = url.origin + url.pathname; } catch { /* 直接進站的來源維持空字串 */ }
      const config: Record<string, unknown> = {
        send_page_view: false,
        page_location: w.location.origin + w.location.pathname,
        page_referrer: referrer,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      };
      const campaigns: Record<string, string> = { utm_source: "campaign_source", utm_medium: "campaign_medium", utm_campaign: "campaign_name", utm_id: "campaign_id", utm_term: "campaign_term", utm_content: "campaign_content" };
      const query = new URLSearchParams(w.location.search);
      for (const [key, name] of Object.entries(campaigns)) {
        const value = query.get(key);
        if (value && value.length <= 100 && !/[@\r\n]/.test(value)) config[name] = value;
      }
      ga("js", new Date());
      ga("config", GA_ID, config);
      load("twb-ga-sdk", `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
      if (!w.fbq) {
        const queue = function (...args: unknown[]) {
          if (queue.callMethod) queue.callMethod(...args);
          else queue.queue.push(args);
        } as PixelQueue;
        queue.queue = [];
        queue.push = queue;
        queue.loaded = true;
        queue.version = "2.0";
        w.fbq = queue;
        w._fbq = queue;
      }
      meta("consent", "grant");
      meta("set", "autoConfig", false, META_ID);
      meta("init", META_ID);
      load("twb-meta-sdk", "https://connect.facebook.net/en_US/fbevents.js");
    }
    meta("consent", allowed ? "grant" : "revoke");
    if (allowed && !pageSent) {
      pageSent = true;
      ga("event", "page_view", { page_location: w.location.origin + w.location.pathname, page_title: doc.title, send_to: GA_ID });
      meta("trackSingle", META_ID, "PageView");
    }
    if (!allowed) clearCookies();
  }
  return { readChoice, applyChoice };
}

let tracking: ReturnType<typeof createTracking> | undefined;
export function getTracking() { return tracking ||= createTracking(window, document); }
