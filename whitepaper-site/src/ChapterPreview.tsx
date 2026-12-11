import { useEffect, useState } from "react";
import { ArrowUpRight, BookOpen, ChevronDown, ChevronLeft, ChevronRight, Download, ExternalLink } from "lucide-react";
import { chapters, literatureReviews, researchContexts, researchSources } from "./content";
import { ResearchDiagram } from "./ResearchDiagram";
import { LiteratureReview } from "./LiteratureReview";

const pages = [
  { id: "overview", title: "八章研究導讀" },
  ...chapters,
  { id: "appendix", title: "完整 PDF 收錄內容" },
  { id: "references", title: "研究與參考資料" },
];

function FullPaperLink({ details }: { details?: string }) {
  return (
    <aside className="research-pdf" aria-label="領取完整白皮書">
      <BookOpen size={27} strokeWidth={1.4} />
      <div><h2>把完整方法帶回團隊</h2>
        <p>{details ? `完整 PDF 延伸閱讀：${details}` : "50 頁完整白皮書，收錄八章論述、27 張清晰圖表、實務案例與管理附錄"}</p>
        <a className="button primary" href="/#download"><Download size={17} />填寫 Email，領取完整 PDF</a>
      </div>
    </aside>
  );
}

function FrameworkOverview() {
  return <div className="research-framework" aria-label="全書四組框架及各自用途">
    <div className="framework-people"><span>人才配置</span><div><p><strong>M</strong>行銷專業責任</p><p><strong>A</strong>AI 工作能力</p></div></div>
    <div className="framework-tools"><p><strong>C</strong><span>看單項技能的深度</span></p><p><strong>S</strong><span>看方法資產的狀態</span></p></div>
  </div>;
}

export function ChapterPreview({ id }: { id: string }) {
  const chapter = chapters.find((c) => c.id === id);
  const page = pages.find((p) => p.id === id);
  const index = chapters.findIndex((c) => c.id === id);
  const [navOpen, setNavOpen] = useState(() => matchMedia("(min-width: 901px)").matches);
  useEffect(() => { document.title = `${page?.title || "章節重點"}｜2027 行銷人才職能白皮書`; }, [page?.title]);
  if (!page) return <main id="main" className="missing"><h1>從八章重點開始閱讀</h1><a href="/read/overview">查看八章研究導讀</a></main>;
  return (
    <main id="main" className="research-layout">
      <aside className="research-sidebar">
        <a className="research-back" href="/"><ChevronLeft size={14} />白皮書首頁</a>
        <a className="research-book-title" href="/read/overview">2027 行銷人才<br />職能白皮書</a>
        <details className="research-nav" open={navOpen} onToggle={(e) => setNavOpen(e.currentTarget.open)}>
          <summary>章節導覽<ChevronDown size={16} /></summary>
          <nav aria-label="白皮書章節">{pages.map((p, n) => <a href={`/read/${p.id}`} key={p.id} aria-current={p.id === id ? "page" : undefined}>
            <span>{n > 0 && n < 9 ? String(n).padStart(2, "0") : ""}</span>{p.id.startsWith("chapter-") ? p.title.replace(/^第.章\s*/, "") : p.title}
          </a>)}</nav>
        </details>
        <a className="research-side-claim" href="/#download"><Download size={15} />領取完整 PDF</a>
        <small>邱煜庭（小黑老師）著<br />v0.2 審閱版</small>
      </aside>
      <article className="research-article">
        <div className="research-topline"><span>{chapter ? `第${"一二三四五六七八"[index]}章` : "2027 行銷人才職能白皮書"}</span><a href="/#download">領取全文<ArrowUpRight size={15} /></a></div>
        {chapter ? <>
          <header className="research-heading"><h1>{chapter.id === "chapter-6" ? <><span className="title-phrase">企業行銷組織的</span><span className="title-phrase">重新設計</span></> : chapter.title.replace(/^第.章\s*/, "")}</h1><p className="research-standfirst">{chapter.intro}</p></header>
          <div className="research-highlights"><h2>本章重點</h2><ul>{chapter.keyPoints.map((point) => <li key={point}>{point}</li>)}</ul></div>
          <p className="research-insight">{chapter.insight}</p>
          {chapter.sections.map((section, sectionIndex) => <div key={section.heading}>
            <section className="research-section" aria-labelledby={`${chapter.id}-section-${sectionIndex}`}><h2 id={`${chapter.id}-section-${sectionIndex}`}>{section.heading}</h2>{section.paragraphs.map((p) => <p key={p}>{p}</p>)}</section>
            {sectionIndex === 0 && <ResearchDiagram id={chapter.id} diagram={chapter.diagram} />}
          </div>)}
          <LiteratureReview chapterId={chapter.id} />
          <aside className="research-application"><h2>帶回工作的一個起點</h2><p>{chapter.application}</p></aside>
          <div className="research-attribution"><span>依《2027 行銷人才職能白皮書》{chapter.title.slice(0, 3)}整理</span><a href="/read/references">研究與參考資料<ExternalLink size={12} /></a></div>
          <FullPaperLink details={chapter.pdfDetails} />
          <nav className="research-pagination" aria-label="相鄰章節">
            <a href={index > 0 ? `/read/${chapters[index - 1].id}` : "/read/overview"}><ChevronLeft size={18} /><span><small>{index > 0 ? "上一章" : "回到目錄"}</small>{index > 0 ? chapters[index - 1].title.replace(/^第.章\s*/, "") : "八章研究導讀"}</span></a>
            {index < chapters.length - 1 && <a href={`/read/${chapters[index + 1].id}`}><span><small>下一章</small>{chapters[index + 1].title.replace(/^第.章\s*/, "")}</span><ChevronRight size={18} /></a>}
          </nav>
        </> : id === "overview" ? <>
          <header className="research-heading research-overview-heading"><h1>看懂人才專長<br />讓工作接得起來</h1><p className="research-standfirst">從行銷人才的價值、AI 工作能力，到方法資產與組織轉型，八章各自整理核心觀點與圖解。先從眼前的工作開始讀，再把完整方法帶回團隊</p></header>
          <FrameworkOverview />
          <div className="research-index">{chapters.map((c, i) => <a href={`/read/${c.id}`} key={c.id}><span>{String(i + 1).padStart(2, "0")}</span><div><h2>{c.title.replace(/^第.章\s*/, "")}</h2><p>{c.description}</p></div><ArrowUpRight size={22} strokeWidth={1.4} /></a>)}</div>
          <FullPaperLink />
        </> : id === "appendix" ? <>
          <header className="research-heading"><h1>把完整論述<br />帶回真實工作</h1><p className="research-standfirst">完整 PDF 收錄八章論述、27 張清晰圖表、實務案例、計算前提與管理附錄，從理解框架延伸到團隊實際應用</p></header>
          <div className="research-contents">
            <section><h2>人才與能力評估</h2><p>人才雙軸、單項能力深度、職缺與能力卡示例，協助企業把工作責任接到能力培養與實際授權</p></section>
            <section><h2>方法資產與維護</h2><p>方法生命週期、適用範圍、維護責任與紀錄示例，讓原始判斷、整理、測試及持續使用各有依據</p></section>
            <section><h2>組織轉型與試點</h2><p>五階段管理交付、進入門檻、停止條件，以及每週廣告診斷試點計畫，將方法接進日常營運</p></section>
            <section><h2>研究與財務前提</h2><p>外部研究範圍、財務推導前提、指標定義與跨產業應用條件，提供閱讀與應用時所需的完整背景</p></section>
          </div><FullPaperLink />
        </> : <>
          <header className="research-heading"><h1>研究與參考資料</h1><p className="research-standfirst">本白皮書結合作者的行銷顧問與 AI 商業導入實務，以及下列七筆外部研究。研究範圍截至 2026 年 12 月 6 日，各章文獻回顧說明研究發現與本章觀點的關係，下方書目整理研究類型、適用範圍與原文位置</p></header>
          <ol className="research-references">{researchSources.map((source) => {
            const context = researchContexts.find((item) => item.number === source.number)!;
            const relatedChapters = literatureReviews.filter((review) => review.paragraphs.some((paragraph) => paragraph.sources.includes(source.number)));
            return <li id={`note-${source.number}`} key={source.number}>
              <span className="bibliography-type">{context.type}</span><p>{source.title}</p>
              <p className="reference-scope">{context.scope}</p><p className="reference-locator"><strong>原文位置</strong>{context.locator}</p>
              <a href={source.url} target="_blank" rel="noreferrer">開啟原始來源<ExternalLink size={13} /></a>
              <div className="reference-chapters"><span>章節討論</span>{relatedChapters.map((review) => <a key={review.id} href={`/read/${review.id}#${review.id}-literature`}>{chapters.find((item) => item.id === review.id)!.title.slice(0, 3)}文獻回顧</a>)}</div>
            </li>;
          })}</ol><FullPaperLink />
        </>}
      </article>
    </main>
  );
}
