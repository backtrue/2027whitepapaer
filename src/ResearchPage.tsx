import { ResearchNotice } from "./ResearchNotice";
import { FRAMEWORK_LINE, whitepaperUrl } from "../shared/links";

export function ResearchPage() {
  return (
    <main id="main" className="research-page">
      <h1>關於這份測驗</h1>
      <p>
        「2027 行銷人戰力測驗」透過行銷專業與 AI
        工作能力兩個面向，探索不同的角色與成長方向
      </p>
      <p>
        測試作答與自願填寫的難度回饋，用來檢查題目難度、調整測驗及彙整匿名統計
      </p>
      <ResearchNotice />
      <p>
        正式版本將累積匿名樣本，供《2027
        行銷人才職能白皮書》分析。研究結論將揭露招募管道與樣本限制，以有效完成樣本為分母
      </p>
      <p>{FRAMEWORK_LINE}</p>
      <a className="secondary" href={whitepaperUrl("research", "research")}>
        看白皮書
      </a>
      <a className="secondary" href="/">
        回到測驗首頁
      </a>
    </main>
  );
}
