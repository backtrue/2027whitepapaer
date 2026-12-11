import { ExternalLink } from "lucide-react";
import { literatureReviews, researchContexts, researchSources } from "./content";

export function LiteratureReview({ chapterId }: { chapterId: string }) {
  const review = literatureReviews.find((item) => item.id === chapterId);
  if (!review) return null;
  const numbers = [...new Set(review.paragraphs.flatMap((paragraph) => paragraph.sources))];
  return <section className="research-literature" aria-labelledby={`${chapterId}-literature`}>
    <header><span className="literature-label">研究脈絡</span><h2 id={`${chapterId}-literature`}>文獻回顧</h2><p className="literature-topic">{review.topic}</p></header>
    <div className="literature-prose">{review.paragraphs.map((paragraph, index) => <p key={index}>{paragraph.text}{paragraph.sources.map((number) => {
      const source = researchSources.find((item) => item.number === number)!;
      const context = researchContexts.find((item) => item.number === number)!;
      return <a className="literature-citation" href={source.url} key={number} target="_blank" rel="noreferrer" aria-label={`閱讀原始研究：${context.citation}，文獻 ${number}`}>（{context.citation}）<sup>[{number}]</sup></a>;
    })}</p>)}</div>
    <section className="chapter-bibliography" aria-labelledby={`${chapterId}-bibliography`}>
      <h3 id={`${chapterId}-bibliography`}>本章參考文獻</h3>
      <ol>{numbers.map((number) => {
        const source = researchSources.find((item) => item.number === number)!;
        const context = researchContexts.find((item) => item.number === number)!;
        return <li key={number} value={number}><span className="bibliography-number" aria-hidden="true">[{number}]</span><div><p>{source.title}</p><span className="bibliography-type">{context.type}</span><div className="bibliography-links"><a href={source.url} target="_blank" rel="noreferrer">原始研究<ExternalLink size={12} /></a><a href={`/read/references#note-${number}`}>全書書目與研究範圍</a></div></div></li>;
      })}</ol>
    </section>
  </section>;
}
