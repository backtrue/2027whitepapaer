import type { ObjectiveReview } from "../shared/types";
import { levelTitle } from "./roles";

export function AnswerReview({ items }: { items: ObjectiveReview[] }) {
  return (
    <section
      className="answer-review"
      id="answer-review"
      aria-labelledby="answer-review-heading"
    >
      <h2 id="answer-review-heading">這次的情境題，逐題看懂</h2>
      <p>{items.length} 道題目，完整保留你的選擇、正確答案與判斷理由</p>
      <div className="answer-review-list">
        {items.map((item) => (
          <details
            key={item.question_id}
            className="answer-review-item"
            open={!item.is_correct}
          >
            <summary>
              <span>
                第 {item.display_order} 題・{levelTitle(item.level_tag)}
              </span>
              <span
                className={
                  item.is_correct ? "review-correct" : "review-revisit"
                }
              >
                {item.is_correct
                  ? "答對"
                  : item.selected_option.option_id === "unknown"
                    ? "選擇不知道"
                    : "一起看解析"}
              </span>
            </summary>
            <div className="answer-review-body">
              <p className="review-prompt">
                {item.prompt.replace(/^【測試題】/, "")}
              </p>
              <ul
                className="review-options"
                aria-label={`第 ${item.display_order} 題選項與作答`}
              >
                {item.options.map((option) => {
                  const selected =
                    option.option_id === item.selected_option.option_id;
                  const correct =
                    option.option_id === item.correct_option.option_id;
                  return (
                    <li
                      key={option.option_id}
                      className={`${selected ? "review-selected " : ""}${correct ? "review-answer" : ""}`}
                    >
                      <span className="review-option-letter">
                        {option.option_id === "unknown"
                          ? "－"
                          : option.option_id.toUpperCase()}
                      </span>
                      <span>{option.text}</span>
                      <span className="review-option-tags">
                        {selected && <strong>你的選擇</strong>}
                        {correct && <strong>正解</strong>}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <h3>為什麼這樣判斷</h3>
              <p className="review-explanation">{item.explanation}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
