import { describe, expect, it } from "vitest";
import { CONSENT_KEY, createTracking, isTrackedPath, GA_ID, META_ID } from "../src/tracking";

function browser(choice: string | null = null, url = "https://whitepaper.thinkwithblack.com/read/chapter-2") {
  const storage = new Map<string, string>();
  if (choice !== null) storage.set(CONSENT_KEY, choice);
  const scripts: any[] = [];
  const cookies: string[] = [];
  const w: any = { location: new URL(url), localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) } };
  const d: any = { title: "第二章 AI 時代的行銷工作", referrer: "https://thinkwithblack.com/marketing-skills/?email=reader%40example.com#private", getElementById: (id: string) => scripts.find((s) => s.id === id), createElement: () => ({ dataset: {} }), head: { appendChild: (script: unknown) => scripts.push(script) } };
  Object.defineProperty(d, "cookie", { set: (value: string) => cookies.push(value) });
  const tracking = createTracking(w, d);
  const ga = () => w.dataLayer.map((args: IArguments) => Array.from(args));
  const meta = () => w.fbq?.queue ?? [];
  return { w, d, scripts, cookies, storage, tracking, ga, meta };
}

describe("GA 與 Meta 依系列網站的選擇載入", () => {
  it("初次、無效選擇與拒絕均維持關閉並保留本機同意狀態", () => {
    for (const choice of [null, "other", "rejected"]) {
      const b = browser(choice);
      b.tracking.applyChoice(b.tracking.readChoice());
      expect(b.scripts).toHaveLength(0);
      expect(b.w.fbq).toBeUndefined();
      expect(b.w[`ga-disable-${GA_ID}`]).toBe(true);
      expect(b.ga().some((args: unknown[]) => args[0] === "event" || args[0] === "config")).toBe(false);
      expect(b.ga()[0]).toEqual(["consent", "default", expect.objectContaining({ analytics_storage: "denied", ad_storage: "denied" })]);
    }
  });
  it("接受後將 PageView 送往指定 GA 與 Pixel，Meta 採手動設定", () => {
    const b = browser();
    b.tracking.applyChoice("accepted", true);
    expect(b.storage.get(CONSENT_KEY)).toBe("accepted");
    expect(b.scripts.map((s) => s.src)).toEqual([`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`, "https://connect.facebook.net/en_US/fbevents.js"]);
    expect(b.ga()).toContainEqual(["event", "page_view", expect.objectContaining({ page_location: "https://whitepaper.thinkwithblack.com/read/chapter-2", send_to: GA_ID })]);
    expect(b.meta()).toContainEqual(["set", "autoConfig", false, META_ID]);
    expect(b.meta()).toContainEqual(["init", META_ID]);
    expect(b.meta()).toContainEqual(["trackSingle", META_ID, "PageView"]);
  });
  it("同頁重複接受與撤回後再接受，維持一次 SDK 與 PageView", () => {
    const b = browser();
    for (const choice of ["accepted", "accepted", "rejected", "accepted"] as const) b.tracking.applyChoice(choice, true);
    expect(b.scripts).toHaveLength(2);
    expect(b.ga().filter((args: unknown[]) => args[0] === "config")).toHaveLength(1);
    expect(b.ga().filter((args: unknown[]) => args[0] === "event")).toHaveLength(1);
    expect(b.meta().filter((args: unknown[]) => args[0] === "init")).toHaveLength(1);
    expect(b.meta().filter((args: unknown[]) => args[0] === "trackSingle")).toHaveLength(1);
    expect(b.meta()).toContainEqual(["consent", "revoke"]);
  });
  it("撤回後停用 GA、撤回 Pixel 並清除 GA 與 Meta 的本機及系列 Cookie", () => {
    const b = browser("accepted");
    b.tracking.applyChoice(b.tracking.readChoice());
    b.tracking.applyChoice("rejected", true);
    expect(b.storage.get(CONSENT_KEY)).toBe("rejected");
    expect(b.w[`ga-disable-${GA_ID}`]).toBe(true);
    expect(b.ga().at(-1)).toEqual(["consent", "update", expect.objectContaining({ analytics_storage: "denied", ad_user_data: "denied" })]);
    expect(b.meta().at(-1)).toEqual(["consent", "revoke"]);
    for (const name of ["_ga", "_ga_T2PJR9T5EN", "_fbp", "_fbc"]) expect(b.cookies.some((cookie) => cookie.startsWith(name + "=;") && cookie.includes("Max-Age=0"))).toBe(true);
    expect(b.cookies.some((cookie) => cookie.includes("Domain=.thinkwithblack.com"))).toBe(true);
  });
  it("重載沿用已保存選擇，新的章節各自記錄一次瀏覽", () => {
    for (const path of ["/", "/read/chapter-5", "/privacy"]) {
      const b = browser("accepted", "https://whitepaper.thinkwithblack.com" + path);
      b.tracking.applyChoice(b.tracking.readChoice());
      expect(b.ga().filter((args: unknown[]) => args[0] === "event")).toHaveLength(1);
      expect(b.ga().at(-1)[2].page_location).toBe("https://whitepaper.thinkwithblack.com" + path);
    }
    const rejected = browser("rejected");
    rejected.tracking.applyChoice(rejected.tracking.readChoice());
    expect(rejected.scripts).toHaveLength(0);
  });
  it("GA 使用乾淨網址、referrer 及有效 UTM，表單及其他 query 值留在本站", () => {
    const b = browser(null, "https://whitepaper.thinkwithblack.com/?email=reader%40example.com&name=Reader&utm_source=newsletter&utm_campaign=whitepaper&utm_content=reader%40example.com&utm_term=" + "x".repeat(101) + "#download");
    b.tracking.applyChoice("accepted");
    const config = b.ga().find((args: unknown[]) => args[0] === "config")[2];
    expect(config).toMatchObject({ page_location: "https://whitepaper.thinkwithblack.com/", page_referrer: "https://thinkwithblack.com/marketing-skills/", campaign_source: "newsletter", campaign_name: "whitepaper", send_page_view: false });
    expect(config).not.toHaveProperty("campaign_content");
    expect(config).not.toHaveProperty("campaign_term");
    expect(JSON.stringify(b.ga())).not.toContain("reader@example.com");
    expect(JSON.stringify(b.ga())).not.toContain("Reader");
    expect(b.meta().find((args: unknown[]) => args[0] === "init")).toEqual(["init", META_ID]);
  });
  it("瀏覽器限制保存時，本頁仍依目前選擇套用", () => {
    const b = browser();
    b.w.localStorage = { getItem: () => { throw Error("storage"); }, setItem: () => { throw Error("storage"); } };
    expect(b.tracking.readChoice()).toBe(null);
    expect(() => b.tracking.applyChoice("accepted", true)).not.toThrow();
    expect(b.scripts).toHaveLength(2);
    b.tracking.applyChoice("rejected", true);
    expect(b.w[`ga-disable-${GA_ID}`]).toBe(true);
  });
});

describe("找不到的頁面與 /admin 不追蹤", () => {
  it("只追蹤正常公開頁", () => {
    for (const p of ["/", "/privacy", "/read/overview", "/read/chapter-1", "/read/chapter-8", "/read/appendix", "/read/references", "/read/chapter-3/"])
      expect(isTrackedPath(p)).toBe(true);
    for (const p of ["/admin", "/admin/", "/admin/anything", "/no-such-page", "/read", "/read/nope", "/read/chapter-9"])
      expect(isTrackedPath(p)).toBe(false);
  });
  it("已接受 Cookie 時，/admin 與找不到的頁面仍不載入 GA 與 Meta", () => {
    for (const url of ["https://whitepaper.thinkwithblack.com/admin", "https://whitepaper.thinkwithblack.com/no-such-page"]) {
      const b = browser("accepted", url);
      b.tracking.applyChoice(b.tracking.readChoice());
      expect(b.scripts).toHaveLength(0);
      expect(b.w.fbq).toBeUndefined();
      expect(b.ga().some((args: unknown[]) => args[0] === "event" || args[0] === "config")).toBe(false);
    }
  });
  it("已接受 Cookie 時，正常頁仍送出 PageView", () => {
    const b = browser("accepted", "https://whitepaper.thinkwithblack.com/");
    b.tracking.applyChoice(b.tracking.readChoice());
    expect(b.scripts).toHaveLength(2);
    expect(b.meta()).toContainEqual(["trackSingle", META_ID, "PageView"]);
  });
});
