import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AnalyticsConsent } from "../src/AnalyticsConsent";
import { applyConsent, resetTrackingState } from "../src/analytics";
import { trackingConfig, trackingHosts } from "../shared/tracking";
import handler from "../worker/index";
import type { Env } from "../worker/index";

const scripts: { id: string; src: string }[] = [];
const clearedCookies: string[] = [];

function installBrowser(path: string) {
  scripts.length = 0;
  clearedCookies.length = 0;
  resetTrackingState();
  const view: Record<string, unknown> = {};
  vi.stubGlobal("window", view);
  vi.stubGlobal("location", {
    origin: "https://quiz.thinkwithblack.com",
    pathname: path,
    hostname: "quiz.thinkwithblack.com",
  });
  vi.stubGlobal("document", {
    title: "2027 行銷人戰力測驗",
    getElementById: (id: string) => scripts.find((script) => script.id === id),
    createElement: () => ({ id: "", async: false, src: "" }),
    head: {
      appendChild: (script: { id: string; src: string }) => {
        scripts.push({ id: script.id, src: script.src });
      },
    },
    get cookie() {
      return clearedCookies.at(-1) ?? "";
    },
    set cookie(value: string) {
      clearedCookies.push(value);
    },
  });
  vi.stubGlobal("localStorage", {
    getItem: () => null,
    setItem: () => undefined,
  });
}

afterEach(() => {
  resetTrackingState();
  vi.unstubAllGlobals();
});

function gtagEvents() {
  const view = window as unknown as { dataLayer?: ArrayLike<unknown>[] };
  return (view.dataLayer ?? [])
    .map((entry) => Array.from(entry))
    .filter((entry) => entry[0] === "event");
}

describe("衡量工具", () => {
  it("接受後只送頁面瀏覽，編號來自同一份設定", () => {
    installBrowser("/");
    applyConsent("/", "accepted");
    expect(scripts.map((script) => script.src)).toEqual([
      `https://www.googletagmanager.com/gtag/js?id=${trackingConfig.gaMeasurementId}`,
      "https://connect.facebook.net/en_US/fbevents.js",
    ]);
    const view = window as unknown as {
      dataLayer?: ArrayLike<unknown>[];
      fbq?: { queue?: unknown[][] };
    };
    expect(gtagEvents()).toEqual([
      [
        "event",
        "page_view",
        {
          page_location: "https://quiz.thinkwithblack.com/",
          page_title: "2027 行銷人戰力測驗",
          page_referrer: "",
          send_to: trackingConfig.gaMeasurementId,
        },
      ],
    ]);
    expect(view.fbq?.queue).toContainEqual([
      "trackSingle",
      trackingConfig.metaPixelId,
      "PageView",
    ]);
    expect(JSON.stringify(view.dataLayer)).not.toMatch(
      /email|submission|answer|option_id/i,
    );
  });

  it("後台與分享頁不載入腳本，也不送頁面事件", () => {
    for (const path of ["/admin", "/share/M3A1"]) {
      installBrowser(path);
      applyConsent(path, "accepted");
      expect(scripts).toEqual([]);
      expect(gtagEvents()).toEqual([]);
    }
  });

  it("拒絕時不送事件，並清掉衡量 Cookie", () => {
    installBrowser("/");
    applyConsent("/", "rejected");
    expect(scripts).toEqual([]);
    expect(clearedCookies.join("\n")).toContain("_ga_T2PJR9T5EN=; Max-Age=0");
    expect(clearedCookies.join("\n")).toContain("_fbp=; Max-Age=0");
  });

  it("內容安全政策允許同一組衡量網址", async () => {
    const response = await handler.fetch(
      new Request("https://quiz.thinkwithblack.com/"),
      {
        APP_ENV: "development",
        ACTIVE_QUIZ_VERSION: "dev-2027-v7",
        DB: {} as D1Database,
      } as Env,
    );
    const policy = response.headers.get("Content-Security-Policy") ?? "";
    for (const host of [
      ...trackingHosts.script,
      ...trackingHosts.image,
      ...trackingHosts.connect,
    ])
      expect(policy).toContain(host);
  });
});

describe("Cookie 選擇", () => {
  it("尚未選擇時顯示說明，並連到既有隱私權政策", () => {
    vi.stubGlobal("localStorage", { getItem: () => null });
    const html = renderToStaticMarkup(<AnalyticsConsent path="/" />);
    expect(html).toContain("分析與廣告 Cookie");
    expect(html).toContain("Google Analytics 和 Meta Pixel");
    expect(html).toContain(trackingConfig.privacyPolicyUrl);
    expect(html).toContain("接受");
    expect(html).toContain("拒絕");
    expect(html).not.toMatch(/email|submission_id/i);
  });
});
