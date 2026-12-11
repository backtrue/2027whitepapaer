import { useEffect, useState } from "react";
import { trackingConfig } from "../shared/tracking";
import {
  applyConsent,
  readConsent,
  storeConsent,
  type ConsentChoice,
} from "./analytics";

/**
 * 頁尾的 Cookie 選擇。接受之後才載入 Google Analytics 與 Meta Pixel。
 * 選擇只留在這個瀏覽器，不會寫進匿名研究資料。
 */
export function AnalyticsConsent({ path }: { path: string }) {
  const [choice, setChoice] = useState<ConsentChoice | null>(readConsent);
  const [open, setOpen] = useState(
    () => !["accepted", "rejected"].includes(readConsent() ?? ""),
  );
  useEffect(() => {
    applyConsent(path, choice);
  }, [path, choice]);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== trackingConfig.consentStorageKey && event.key !== null)
        return;
      setChoice(readConsent());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const choose = (next: ConsentChoice) => {
    storeConsent(next);
    setChoice(next);
    setOpen(false);
  };
  return (
    <>
      <button
        type="button"
        className="analytics-settings"
        onClick={() => setOpen(true)}
      >
        Cookie 設定
      </button>
      {open && (
        <section
          className="analytics-consent"
          aria-labelledby="analytics-consent-title"
        >
          <div>
            <h2 id="analytics-consent-title">分析與廣告 Cookie</h2>
            <p>
              接受後，我們會使用 Google Analytics 和 Meta Pixel
              了解頁面使用情況及衡量行銷成效。你可以從頁尾的「Cookie
              設定」修改選擇{" "}
              <a href={trackingConfig.privacyPolicyUrl}>隱私權政策</a>
            </p>
          </div>
          <div className="analytics-actions">
            <button type="button" onClick={() => choose("rejected")}>
              拒絕
            </button>
            <button type="button" onClick={() => choose("accepted")}>
              接受
            </button>
          </div>
        </section>
      )}
    </>
  );
}
