import type { Ref } from "react";

export function QuestionPrompt({
  prompt,
  titleRef,
}: {
  prompt: string;
  titleRef?: Ref<HTMLHeadingElement>;
}) {
  const paragraphs = prompt
    .replace(/^【測試題】|^【測試選項】/, "")
    .trim()
    .split(/\n\s*\n/);
  const question = paragraphs.pop()!;
  return (
    <>
      {paragraphs.length > 0 && (
        <div className="question-context" id="question-context">
          {paragraphs.map((text, index) => (
            <p key={index}>{text}</p>
          ))}
        </div>
      )}
      <h1
        tabIndex={-1}
        ref={titleRef}
        aria-describedby={
          paragraphs.length > 0 ? "question-context" : undefined
        }
      >
        {question}
      </h1>
    </>
  );
}
