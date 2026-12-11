/**
 * 測驗站與 thinkwithblack.com、白皮書站共用的公開衡量編號。
 * 這些編號本來就出現在瀏覽器裡，不是密鑰。
 */
export const trackingConfig = {
  gaMeasurementId: "G-T2PJR9T5EN",
  metaPixelId: "1896556794468089",
  consentStorageKey: "twb-cookie-consent-v1",
  privacyPolicyUrl: "https://eccal.thinkwithblack.com/privacy-policy",
} as const;

/** 接受 Cookie 之後，瀏覽器才會連到這些網址。 */
export const trackingHosts = {
  script: ["https://www.googletagmanager.com", "https://connect.facebook.net"],
  image: [
    "https://*.google-analytics.com",
    "https://www.googletagmanager.com",
    "https://www.facebook.com",
  ],
  connect: [
    "https://www.googletagmanager.com",
    "https://*.google-analytics.com",
    "https://*.analytics.google.com",
    "https://*.google.com",
    "https://www.facebook.com",
    "https://connect.facebook.net",
  ],
} as const;

/** 後台與分享頁不送頁面事件，與目前線上測驗站相同。 */
export function isTrackedPath(path: string): boolean {
  return !path.startsWith("/admin") && !path.startsWith("/share");
}
