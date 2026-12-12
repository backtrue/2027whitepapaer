import { useEffect, useRef, useState } from "react";
import { CONSENT_KEY, getTracking, isTrackedPath, type ConsentChoice } from "./tracking";

export function TrackingConsent() {
  const [open, setOpen] = useState(false);
  const banner = useRef<HTMLElement>(null);
  const settings = useRef<HTMLButtonElement>(null);
  const reject = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const tracking = getTracking();
    const choice = tracking.readChoice();
    tracking.applyChoice(choice);
    setOpen(choice === null);
    const sync = (event: StorageEvent) => {
      if (event.key !== CONSENT_KEY && event.key !== null) return;
      const value = tracking.readChoice();
      tracking.applyChoice(value);
      setOpen(value === null);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    const oldPadding = document.body.style.paddingBottom;
    const oldScroll = document.documentElement.style.scrollPaddingBottom;
    const sync = () => {
      const space = open && banner.current ? `${banner.current.offsetHeight + 32}px` : "";
      document.body.style.paddingBottom = space;
      document.documentElement.style.scrollPaddingBottom = space;
    };
    sync();
    const observer = new ResizeObserver(sync);
    if (banner.current) observer.observe(banner.current);
    return () => {
      observer.disconnect();
      document.body.style.paddingBottom = oldPadding;
      document.documentElement.style.scrollPaddingBottom = oldScroll;
    };
  }, [open]);
  function choose(choice: ConsentChoice) {
    getTracking().applyChoice(choice, true);
    setOpen(false);
    settings.current?.focus({ preventScroll: true });
  }
  if (!isTrackedPath(window.location.pathname)) return null;
  return <>
    <button id="twb-cookie-settings" className="cookie-settings" type="button" ref={settings} onClick={() => { setOpen(true); requestAnimationFrame(() => reject.current?.focus()); }}>Cookie 設定</button>
    {open && <section id="twb-cookie-consent" className="cookie-consent" role="region" aria-labelledby="twb-cookie-title" ref={banner}>
      <div><h2 id="twb-cookie-title">分析與廣告 Cookie</h2><p>接受後，我們會使用 Google Analytics 與 Meta 了解頁面使用情況、衡量行銷成效。你可以隨時從頁尾的「Cookie 設定」修改選擇 <a href="/privacy">資料使用說明</a></p></div>
      <div className="cookie-actions"><button type="button" ref={reject} onClick={() => choose("rejected")}>拒絕</button><button type="button" onClick={() => choose("accepted")}>接受</button></div>
    </section>}
  </>;
}
