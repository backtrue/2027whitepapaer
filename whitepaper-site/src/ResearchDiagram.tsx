import { ArrowDown, ArrowRight, ExternalLink } from "lucide-react";
import { aLevels, mLevels, type ChapterSummary } from "./content";

export function ResearchDiagram({ diagram, id }: { diagram: ChapterSummary["diagram"]; id: string }) {
  const sequential = diagram.kind === "sequence";
  return (
    <figure className={`research-diagram diagram-${diagram.kind}`} aria-labelledby={`${id}-diagram-title`}>
      <figcaption id={`${id}-diagram-title`}>{diagram.title}</figcaption>
      {diagram.kind === "matrix" ? <>
        <div className="matrix-axis"><span>AI 工作能力 <strong>A</strong></span><span>行銷專業責任 <strong>M</strong></span></div>
        <div className="research-matrix-scroll" tabIndex={0} role="region" aria-label="M×A 雙軸矩陣，可水平捲動">
          <table className="research-matrix">
            <caption className="visually-hidden">行銷專業 M0 至 M4 與 AI 工作能力 A1 至 A4 各自獨立認定</caption>
            <thead><tr><td />{mLevels.map((m) => <th scope="col" key={m.code}><strong>{m.code}</strong><span>{m.name}</span></th>)}</tr></thead>
            <tbody>{[...aLevels].reverse().map((a) => <tr key={a.code}>
              <th scope="row"><strong>{a.code}</strong><span>{a.name}</span></th>
              {mLevels.map((m) => { const code = `${m.code}${a.code}`; return <td key={code} className={code === "M3A1" ? "matrix-business" : code === "M1A3" ? "matrix-system" : ""}>{code}</td>; })}
            </tr>)}</tbody>
          </table>
        </div>
        <div className="matrix-pair"><span><i className="business-dot" />M3A1 商業判斷</span><span aria-hidden="true">＋</span><span><i className="system-dot" />M1A3 系統建構</span></div>
      </> : <ol className="diagram-items">
        {diagram.items.map((item, index) => <li key={item.label}>
          {item.code && <span className="diagram-code">{item.code}</span>}
          <div><h3>{item.label}</h3><p>{item.detail}</p></div>
          {sequential && index < diagram.items.length - 1 && <span className="diagram-connector" aria-hidden="true"><ArrowRight className="horizontal-arrow" size={20} /><ArrowDown className="vertical-arrow" size={20} /></span>}
        </li>)}
      </ol>}
      <p className="diagram-note">{diagram.note}</p>
      <div className="diagram-sources">{diagram.sourceFigures.map((number) => <a key={number} href={`/figures/figure-${String(number).padStart(2, "0")}.svg`} target="_blank" rel="noreferrer">白皮書圖 {number}<ExternalLink size={12} /></a>)}</div>
    </figure>
  );
}
