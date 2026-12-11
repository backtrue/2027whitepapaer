import {
  useState,
  useEffect,
  useRef,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Grid2X2,
  BookOpen,
  Download,
  ChevronRight,
  ChevronDown,
  X,
  Plus,
  Check,
  Mail,
  Menu,
  ExternalLink,
  Layers3,
  Users,
  Compass,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import {
  chapters,
  characters,
  mLevels,
  aLevels,
  chapterDescriptions,
  quizUrl,
} from "./content";

import { ChapterPreview } from "./ChapterPreview";
import { TrackingConsent } from "./TrackingConsent";

type Status = { available: boolean; version: string; edition: string };
type Receipt = {
  id: string;
  status: string;
  download: string | null;
  version: string;
  message: string;
};
const routes = { overview: "/read/overview", privacy: "/privacy" };
function useRoute() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const update = () => setPath(location.pathname);
    addEventListener("popstate", update);
    return () => removeEventListener("popstate", update);
  }, []);
  return path;
}
function Brand() {
  return (
    <a className="brand" href="/" aria-label="2027 行銷人才職能白皮書首頁">
      <span className="brand-mark">
        <Grid2X2 size={23} strokeWidth={1.6} />
      </span>
      <span>
        行銷人才職能白皮書<small>ThinkWithBlack 小黑老師</small>
      </span>
    </a>
  );
}
function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="header">
      <div className="header-inner">
        <Brand />
        <button
          className="menu-toggle"
          aria-label={open ? "關閉選單" : "開啟選單"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={23} /> : <Menu size={23} />}
        </button>
        <nav className={open ? "nav is-open" : "nav"} aria-label="主要導覽">
          <a href="/#framework" onClick={() => setOpen(false)}>
            雙軸配置法
          </a>
          <a href="/#chapters" onClick={() => setOpen(false)}>
            章節重點
          </a>
          <a href="/#author" onClick={() => setOpen(false)}>
            關於作者
          </a>
          <a
            className="nav-download"
            href="/#download"
            onClick={() => setOpen(false)}
          >
            <Download size={15} />
            領取完整 PDF
          </a>
        </nav>
      </div>
    </header>
  );
}
function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-promotion">
          <strong>讓 AI 陪你一起做行銷</strong>
          <p>探索 ThinkWithBlack 行銷方法，從商品定位到內容、廣告與數據分析</p>
          <a href="https://thinkwithblack.com/marketing-skills/">探索 Marketing Skills →</a>
        </div>
        <nav className="footer-links" aria-label="頁尾導覽">
          <a href={`${quizUrl}roles`}>角色圖鑑</a>
          <a href={`${quizUrl}research`}>研究說明</a>
          <a href={`${quizUrl}admin`}>研究後台</a>
          <a href="https://eccal.thinkwithblack.com/privacy-policy">隱私權政策</a>
          <a href="https://eccal.thinkwithblack.com/terms-of-service">服務條款</a>
        </nav>
        <p className="footer-company">2027 行銷人才職能研究｜煜言顧問有限公司（ToldYou Inc.）</p>
      </div>
      <TrackingConsent />
    </footer>
  );
}
function Button({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  return (
    <a
      className={secondary ? "button secondary" : "button primary"}
      href={href}
    >
      {children}
    </a>
  );
}
function Book() {
  return (
    <div
      className="publication-scene"
      aria-label="2027 行銷人才職能白皮書封面示意"
    >
      <div className="scene-orbit" />
      <div className="book">
        <div className="book-spine" />
        <div className="book-cover">
          <div className="cover-top">
            <span>ThinkWithBlack</span>
            <Grid2X2 size={18} />
          </div>
          <div className="cover-year">2027</div>
          <div className="cover-title">
            行銷人才
            <br />
            職能白皮書
          </div>
          <div className="cover-subtitle">行銷雙軸配置法</div>
          <div className="cover-art" aria-hidden="true">
            <span className="cover-axis a">A</span>
            <span className="cover-axis m">M</span>
            <div className="cover-grid">
              {Array.from({ length: 20 }, (_, i) => (
                <i
                  key={i}
                  className={
                    i === 8 ? "cover-cell-a" : i === 16 ? "cover-cell-m" : ""
                  }
                />
              ))}
            </div>
            <div className="cover-connection" />
          </div>
          <div className="cover-bottom">
            <span>
              AI 時代的企業人才策略
              <br />
              與專業知識資產化
            </span>
            <span>邱煜庭 著</span>
          </div>
        </div>
        <div className="book-pages" />
      </div>
      <div className="book-note">
        <span className="note-pair">
          <i>M</i>
          <Plus size={14} />
          <i>A</i>
        </span>
        <p>
          看見專長
          <br />
          <strong>讓彼此成為助力</strong>
        </p>
      </div>
      <div className="publication-caption">
        <span className="dot green" /> 行銷專業 <span className="dot purple" />{" "}
        AI 工作能力
      </div>
    </div>
  );
}
function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <div className="year-line">
          <span>2027</span>
          <i />
          行銷人才的下一步
        </div>
        <h1 id="hero-title">
          看見人才專長，
          <br />
          配置團隊的下一步
        </h1>
        <p className="hero-intro">
          從行銷專業到 AI 工作能力
          <br />
          用雙軸找到互補，把經驗留成團隊的方法
        </p>
        <div className="hero-actions">
          <Button href="#download">
            <Download size={18} />
            領取完整 PDF
          </Button>
          <a className="read-link" href={routes.overview}>
            看各章重點 <BookOpen size={17} />
          </a>
        </div>
        <p className="edition-line">
          邱煜庭（小黑老師）著
          <span />8 章完整內容
          <span />
          v0.2 審閱版
        </p>
      </div>
      <Book />
    </section>
  );
}
function ReaderBenefits() {
  return (
    <section className="benefits section-width" aria-label="適讀對象">
      <div className="benefits-intro">
        <span className="small-leaf" />
        <h2>
          你的下一個決定，
          <br />
          從看懂人才開始
        </h2>
      </div>
      <div className="benefit-item">
        <Users size={25} strokeWidth={1.5} />
        <h3>企業經營者與人資</h3>
        <p>看清需要的工作與責任，讓招募、培育與授權有共同依據</p>
      </div>
      <div className="benefit-item">
        <Layers3 size={25} strokeWidth={1.5} />
        <h3>行銷主管</h3>
        <p>依任務配置專長，讓團隊的判斷、交接與品質接得起來</p>
      </div>
      <div className="benefit-item">
        <Compass size={25} strokeWidth={1.5} />
        <h3>行銷工作者</h3>
        <p>找到自己的成長方向，將反覆有效的經驗整理成方法</p>
      </div>
    </section>
  );
}
function Framework() {
  const [selected, setSelected] = useState("M3A1");
  const role = characters.find((x) => x.code === selected);
  const m = mLevels.find((x) => x.code === role?.M)!,
    a = aLevels.find((x) => x.code === role?.A)!;
  return (
    <section id="framework" className="framework">
      <div className="section-width">
        <div className="section-heading">
          <div>
            <span className="section-kicker">行銷雙軸配置法</span>
            <h2>
              懂生意，懂 AI
              <br />
              各有專長，一起完成工作
            </h2>
          </div>
          <p>
            一條軸看行銷專業，一條軸看 AI 工作能力
            <br />
            點選不同組合，看看團隊可以如何配置
          </p>
        </div>
        <div className="framework-body">
          <div className="matrix-panel">
            <div className="matrix-a-title">
              <span>A</span> AI 工作能力
            </div>
            <div
              className="talent-matrix"
              role="group"
              aria-label="行銷專業與 AI 能力 20 種組合"
            >
              <span className="matrix-corner" />
              {mLevels.map((m) => (
                <div className="matrix-column-label" key={m.code}>
                  <strong>{m.code}</strong>
                  <span>{m.name}</span>
                </div>
              ))}
              {[...aLevels].reverse().map((a) => (
                <div className="matrix-row" key={a.code}>
                  <div className="matrix-row-label">
                    <strong>{a.code}</strong>
                    <span>{a.name}</span>
                  </div>
                  {mLevels.map((m) => {
                    const code = m.code + a.code;
                    const c = characters.find((x) => x.code === code)!;
                    return (
                      <button
                        key={code}
                        className={
                          "matrix-cell " + (selected === code ? "selected" : "")
                        }
                        aria-pressed={selected === code}
                        aria-label={`${m.code} × ${a.code} ${c.name}`}
                        onClick={() => setSelected(code)}
                      >
                        <span>{c.name}</span>
                        <small>
                          {m.code} × {a.code}
                        </small>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="matrix-m-title">
              行銷專業 <span>M</span>
            </div>
          </div>
          <div className="role-panel" aria-live="polite">
            <div className="role-code">
              <span>{role?.M}</span>
              <span>×</span>
              <span>{role?.A}</span>
            </div>
            <h3>{role?.name}</h3>
            <p className="role-panel-intro">兩個面向，分別看見專長</p>
            <div className="role-axis">
              <span className="axis-pill m">M</span>
              <div>
                <h4>{m.name}</h4>
                <p>{m.detail}</p>
              </div>
            </div>
            <div className="role-axis">
              <span className="axis-pill a">A</span>
              <div>
                <h4>{a.name}</h4>
                <p>{a.detail}</p>
              </div>
            </div>
            <a href={`${quizUrl}roles/${selected}`} className="role-more">
              查看角色與技能 <ExternalLink size={14} />
            </a>
          </div>
        </div>
        <div className="framework-note">
          <span className="note-symbol">
            <Users size={19} />
          </span>
          <p>
            讓經理定義商業判斷，讓建構者接通資料與工具
            <br className="desktop-break" />
            依真實任務互補配置，每份專業都有位置
          </p>
          <a href="/read/chapter-4">
            看雙軸框架重點 <ChevronRight size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}
function Chapters() {
  return (
    <section id="chapters" className="chapters section-width">
      <div className="section-heading">
        <div>
          <span className="section-kicker">把方法帶回日常工作</span>
          <h2>從人才價值，到組織的下一步</h2>
        </div>
        <a className="read-link" href={routes.overview}>
          查看八章重點 <BookOpen size={17} />
        </a>
      </div>
      <div className="chapter-list">
        {chapters.map((c, i) => (
          <a key={c.id} href={"/read/" + c.id} className="chapter-link">
            <span className="chapter-number">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <h3>{c.title.replace(/^第.章\s*/, "")}</h3>
              <p>{chapterDescriptions[i]}</p>
            </div>
            <ChevronRight size={21} />
          </a>
        ))}
      </div>
      <div className="chapter-extras">
        <span>完整 PDF 收錄八章、27 張圖表與實務紀錄範例</span>
        <div>
          <a href="/read/appendix">完整 PDF 收錄內容</a>
          <a href="/read/references">研究與參考資料</a>
        </div>
      </div>
    </section>
  );
}
function Author() {
  return (
    <section id="author" className="author-section">
      <div className="section-width author-layout">
        <div className="author-monogram" aria-hidden="true">
          <Grid2X2 size={48} strokeWidth={1} />
          <span>小黑老師</span>
          <i>ThinkWithBlack</i>
        </div>
        <div className="author-copy">
          <span className="section-kicker">關於這本白皮書</span>
          <h2>
            讓一次的專業判斷，
            <br />
            成為組織持續使用的能力
          </h2>
          <p>
            邱煜庭（小黑老師）以十五年行銷執行、企業顧問與人才培訓，以及近四年
            AI 商業導入經驗，整理企業反覆遇到的人才與管理問題
          </p>
          <p>
            這本白皮書從真實工作出發，結合行銷人才職能、AI
            工作能力與專業知識資產化，讓團隊在每天的交付裡累積下一次的能力
          </p>
          <div className="author-signature">
            <strong>邱煜庭</strong>
            <span>行銷顧問・ThinkWithBlack</span>
          </div>
        </div>
      </div>
    </section>
  );
}
function ClaimForm() {
  const [status, setStatus] = useState<Status | null>(null),
    [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [receipt, setReceipt] = useState<Receipt | null>(null);
  const id = useRef(crypto.randomUUID());
  const previous = useRef("");
  useEffect(() => {
    fetch("/api/status")
      .then((r) => (r.ok ? (r.json() as Promise<Status>) : Promise.reject()))
      .then(setStatus)
      .catch(() =>
        setStatus({ available: false, version: "v0.2", edition: "審閱版" }),
      );
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const f = new FormData(event.currentTarget);
    const values = {
      email: String(f.get("email") ?? ""),
      name: String(f.get("name") ?? ""),
      company: String(f.get("company") ?? ""),
      role: String(f.get("role") ?? ""),
      updates: f.get("updates") === "on",
      acceptPrivacy: f.get("privacy") === "on",
      website: String(f.get("website") ?? ""),
      source: ["utm_source", "utm_medium", "utm_campaign"]
        .map((k) => {
          let v = new URLSearchParams(location.search).get(k);
          return v ? `${k}=${v.slice(0, 120)}` : "";
        })
        .filter(Boolean)
        .join("&"),
    };
    const fingerprint = JSON.stringify(values);
    if (previous.current && previous.current !== fingerprint)
      id.current = crypto.randomUUID();
    previous.current = fingerprint;
    try {
      const r = await fetch("/api/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: id.current, ...values }),
      });
      const data = (await r.json()) as Receipt & { error?: string };
      if (!r.ok) throw Error(data.error || "領取服務暫時忙碌，請稍後再試");
      if (data.status === "pending") {
        setError(data.message);
        return;
      }
      setReceipt(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "連線待恢復，請稍後再試");
    } finally {
      setPending(false);
    }
  }
  return (
    <section id="download" className="download-section section-width">
      <div className="download-copy">
        <div className="mini-book" aria-hidden="true">
          <BookOpen size={31} strokeWidth={1.3} />
        </div>
        <span className="section-kicker">把方法留在手邊</span>
        <h2>
          領取完整白皮書
          <br />
          帶回團隊，一起找到下一步
        </h2>
        <p>
          想看完整論述與案例，填寫 Email 領取 PDF
          <br />
          完整收錄雙軸配置法、方法資產化與轉型路線
        </p>
        <ul className="download-includes">
          <li>
            <Check size={17} />
            八章完整論述與 27 張圖表
          </li>
          <li>
            <Check size={17} />
            人才、方法與轉型的管理速查
          </li>
          <li>
            <Check size={17} />
            可帶回工作使用的評估範例
          </li>
        </ul>
        <div className="publication-edition">
          <BookOpen size={16} />
          <span>目前提供 v0.2 審閱版</span>
          <a href={routes.overview}>先看章節重點</a>
        </div>
      </div>
      <div className="form-panel">
        {receipt ? (
          <div className="claim-success" role="status" tabIndex={-1}>
            <CheckCircle2 size={45} strokeWidth={1.4} />
            <h3>
              {receipt.status === "delivered" ? "下載信已送達" : "白皮書已備妥"}
            </h3>
            <p>{receipt.message}</p>
            {receipt.download && (
              <a className="button primary" href={receipt.download} download>
                <Download size={18} />
                下載完整 PDF
              </a>
            )}
            <a href={routes.overview} className="read-link">
              繼續看章節重點 <BookOpen size={16} />
            </a>
            <small>有想法或合作需求，直接回覆下載信即可</small>
          </div>
        ) : (
          <form onSubmit={submit}>
            <h3>你的白皮書，寄到這裡</h3>
            <p className="form-intro">Email 用來寄送這次的下載連結</p>
            <label htmlFor="claim-email">
              Email <span className="required">必填</span>
            </label>
            <input
              id="claim-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              maxLength={254}
              required
              disabled={pending}
              aria-describedby={error ? "claim-error" : undefined}
            />
            <div className="form-row">
              <div>
                <label htmlFor="claim-name">
                  怎麼稱呼你 <span>選填</span>
                </label>
                <input
                  id="claim-name"
                  name="name"
                  autoComplete="name"
                  placeholder="你的名字"
                  maxLength={80}
                  disabled={pending}
                />
              </div>
              <div>
                <label htmlFor="claim-role">
                  你的職務 <span>選填</span>
                </label>
                <input
                  id="claim-role"
                  name="role"
                  autoComplete="organization-title"
                  placeholder="例如：行銷主管"
                  maxLength={80}
                  disabled={pending}
                />
              </div>
            </div>
            <label htmlFor="claim-company">
              公司或組織 <span>選填</span>
            </label>
            <input
              id="claim-company"
              name="company"
              autoComplete="organization"
              placeholder="公司或組織名稱"
              maxLength={120}
              disabled={pending}
            />
            <div className="honey" aria-hidden="true">
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <label className="checkbox">
              <input type="checkbox" name="updates" disabled={pending} />
              <span>我想收到後續白皮書與行銷研究更新</span>
            </label>
            <label className="checkbox privacy-check">
              <input
                type="checkbox"
                name="privacy"
                required
                disabled={pending}
              />
              <span>
                我已閱讀
                <a href={routes.privacy} target="_blank" rel="noreferrer">
                  資料使用說明
                </a>
                ，同意為領取白皮書提供以上資料
              </span>
            </label>
            {error && (
              <p id="claim-error" className="form-error" role="alert">
                {error}
              </p>
            )}
            <button
              className="button primary form-submit"
              type="submit"
              disabled={pending}
            >
              <Mail size={18} />
              {pending ? "正在準備下載信" : "寄送白皮書給我"}
            </button>
            {status && !status.available && !error && (
              <p className="service-note">
                下載信服務設定中，您可先
                <a href={routes.overview}>閱讀章節重點</a>
              </p>
            )}
            <p className="form-foot">
              下載信可直接回覆，讓你的想法與問題接上後續交流
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
function QuizBridge() {
  return (
    <aside className="quiz-bridge section-width">
      <div>
        <span className="axis-pair">
          <i>M</i>
          <Plus size={15} />
          <i>A</i>
        </span>
        <div>
          <h3>也看看自己的下一步</h3>
          <p>25 題開發測試版，線上初步推定至 M2、A2</p>
        </div>
      </div>
      <a className="button secondary" href={quizUrl}>
        體驗行銷人戰力測驗 <ExternalLink size={15} />
      </a>
    </aside>
  );
}
function Privacy() {
  return (
    <main id="main" className="privacy-page">
      <a href="/">返回白皮書首頁</a>
      <h1>資料使用說明</h1>
      <p className="policy-date">2026 年 12 月 11 日版本</p>
      <h2>你提供的資料</h2>
      <p>
        領取白皮書需要
        Email。姓名、公司與職務由你選擇填寫，協助我們理解讀者的工作背景
      </p>
      <h2>資料如何使用</h2>
      <p>
        Email
        用於寄送這次領取的白皮書與必要的下載服務通知。勾選「後續白皮書與行銷研究更新」後，會依你的選擇寄送更新內容，並提供退訂入口
      </p>
      <h2>領取與寄送紀錄</h2>
      <p>
        網站保存表單資料、領取時間、白皮書版本、來源活動、資料使用同意版本與寄送狀態，用於處理領取、查詢與重試
      </p>
      <h2>使用的服務</h2>
      <p>
        網站與資料儲存採 Cloudflare，聯絡人、寄信與回信接收採
        Resend。資料依上述用途由這些服務處理，金鑰由網站伺服器管理
      </p>
      <h2>管理你的資料與訂閱</h2>
      <p>
        你可以回覆白皮書下載信，提出查詢、更正、停止使用或刪除資料的需求。後續更新信也提供退訂方式
      </p>
      <h2>分析與廣告 Cookie</h2>
      <p>接受分析與廣告 Cookie 後，網站會使用 Google Analytics 與 Meta Pixel 記錄頁面瀏覽、來源與瀏覽器及裝置資訊，協助分析網站使用情況及衡量行銷成效。這些服務會使用 Cookie 處理相關資訊，資料依 Google 與 Meta 的服務政策處理</p>
      <p>你可以選擇接受或拒絕，並隨時從頁尾「Cookie 設定」調整。拒絕後仍可閱讀章節及領取白皮書，Cookie 選擇與白皮書資料使用同意、後續更新訂閱各自管理</p>
      <h2>與測驗資料的關係</h2>
      <p>
        白皮書領取資料獨立保存。行銷人戰力測驗依其頁面告知處理匿名作答；本網站透過連結提供測驗入口
      </p>
      <Button href="/#download">回到領取表單</Button>
    </main>
  );
}
export function App() {
  const path = useRoute();
  useEffect(() => {
    if (!path.startsWith("/read/"))
      document.title = "2027 行銷人才職能白皮書｜小黑老師 ThinkWithBlack";
    const anchor = document.getElementById(location.hash.slice(1));
    anchor?.scrollIntoView({ behavior: "instant", block: "start" });
  }, [path]);
  return (
    <>
      <a className="skip-link" href="#main">
        跳至主要內容
      </a>
      <Header />
      {path.startsWith("/read/") ? (
        <ChapterPreview id={path.slice(6)} />
      ) : path === "/privacy" ? (
        <Privacy />
      ) : path === "/" ? (
        <main id="main">
          <Hero />
          <ReaderBenefits />
          <Framework />
          <Chapters />
          <Author />
          <ClaimForm />
          <QuizBridge />
        </main>
      ) : (
        <main id="main" className="missing">
          <h1>從白皮書首頁看各章重點</h1>
          <a href="/">前往首頁</a>
        </main>
      )}
      <Footer />
    </>
  );
}
