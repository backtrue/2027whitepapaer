import { developmentQuizV51 } from "./development-v5-1";
import type {
  PrivateQuestion,
  QuizDefinition,
  LevelRule,
} from "../worker/model";

function objective(
  id: string,
  axis: "M" | "A",
  level: string,
  competency: string,
  paragraphs: string[],
  choices: string[],
  correct: string,
): PrivateQuestion {
  return {
    question_id: id,
    axis,
    type: "objective",
    level_tag: level,
    competency_tag: competency,
    prompt: "【測試題】" + paragraphs.join("\n\n"),
    options: [
      ...choices.map((text, i) => ({
        option_id: String.fromCharCode(97 + i),
        text,
      })),
      { option_id: "unknown", text: "不知道", evidence: false },
    ],
    correct_option_id: correct,
    display_order: 0,
  };
}
const additions = [
  objective(
    "M13",
    "M",
    "M1",
    "操作技能",
    [
      "電商的這組廣告已核定要帶來完成付款的訂單。網站的流程是先建立訂單，再讓客人付款，付款失敗的訂單也會留在後台",
      "你測試後發現，網站在建立訂單時就送出一次「購買事件」，所以待付款和付款失敗都被廣告報表記成購買。購買事件會用來調整這組廣告的投放",
      "你負責修正事件設定與驗收，哪一種做法符合本次付款目標？",
    ],
    [
      "保留建立訂單時的購買事件，在週報用已付款金額檢查投放成效",
      "把購買事件移到付款成功後，分別試走成功與失敗付款核對觸發",
      "保留現有購買事件，另外送出付款成功事件，兩者一起作投放目標",
      "把建立訂單改成點擊付款按鈕時送出，核對事件數是否接近付款數",
    ],
    "b",
  ),
  objective(
    "A9",
    "A",
    "A1",
    "交辦驗收",
    [
      "你要請 AI 根據一份已核准的課程資料，寫三則招生活動貼文。每則要給第一次接觸課程的人看，包含日期、費用與報名方式，並控制在 150 字內",
      "課程資料只有本次活動的內容。你希望 AI 寫完後，自己能逐則核對是否可交付",
      "哪一份交辦最適合直接開始這項工作？",
    ],
    [
      "附上課程資料與舊文，請 AI 沿用舊文的日期和費用，寫三則新貼文",
      "附上課程資料與品牌語氣，請 AI 自訂讀者與篇幅，先寫三則讓主管挑",
      "附上課程資料與讀者條件，請 AI 寫三則各限 150 字，逐則列齊指定資訊",
      "附上課程資料與熱門貼文，請 AI 補上常見優惠，再寫三則吸引新客的文案",
    ],
    "c",
  ),
  objective(
    "A10",
    "A",
    "A1",
    "交辦驗收",
    [
      "你請 AI 把三場活動的報名數與實際到場數整理成簡報。原始報表列出每場的兩個人數，團隊已約定到場率為「實際到場數 ÷ 報名數」",
      "AI 交回的簡報版面整齊，但你還沒核對數字。這份簡報下午要給主管決定下一場活動的安排",
      "你會先採哪種方式完成驗收？",
    ],
    [
      "逐場對回報名和到場人數，重算到場率，再核對簡報中的活動排序",
      "檢查三場數字加總是否一致，保留 AI 算好的各場到場率和排名",
      "請同一個 AI 再檢查一次簡報，採用它確認過的到場率和活動排名",
      "抽查報名最多的那一場資料，確認正確後沿用其餘兩場的數字與排名",
    ],
    "a",
  ),
  objective(
    "A11",
    "A",
    "A2",
    "方法整理",
    [
      "你每週用 AI 整理不同產品的介紹文。同事要接手，下週會換一批產品，價格、規格和適合對象都會改變，品牌語氣和交稿格式則相同",
      "你要把這項工作整理成同事能重複使用的方法",
      "哪一種整理方式最能配合每週換產品的情況？",
    ],
    [
      "把本週對話留成完整範例，請同事每週對照舊文，逐項修改產品資訊",
      "把產品名放進提示語清單，請同事沿用本週的規格與價格格式交稿",
      "把本週成品做成版面範本，請同事交稿前向業務確認每一處產品描述",
      "把品牌要求寫成共用步驟，產品資訊另填固定欄位，再依清單驗收",
    ],
    "d",
  ),
  objective(
    "A12",
    "A",
    "A2",
    "方法整理",
    [
      "團隊有一套 AI 摘要方法，已用在三個品牌。最近換了一個模型版本，同樣的輸入資料偶爾會漏掉客戶要求的摘要欄位。你手上保留了三個品牌的測試資料與原先的驗收條件",
      "下週要讓同事繼續使用這套方法，你負責更新操作說明",
      "你會採哪種做法，確認更新後的方法仍適合重複使用？",
    ],
    [
      "選一份最近成功的摘要作範例，更新版本名稱，請同事依新範例交件",
      "重跑三個品牌的測試資料，按原條件核對，修正步驟後再重跑並更新說明",
      "保留原方法和成功範例，請同事每次交稿時自行補齊模型漏掉的欄位",
      "用篇幅最長的品牌資料測一次，確認欄位齊全後把新版方法交給所有同事",
    ],
    "b",
  ),
];
const ids = [
  "M01",
  "M02",
  "M09",
  "M03",
  "M04",
  "M13",
  "M05",
  "M06",
  "M07",
  "M08",
  "M12",
  "M11",
  "A1",
  "A9",
  "A10",
  "A3",
  "A11",
  "A12",
  "A5",
  "A6",
  "A7",
  "A8",
  "role",
  "experience",
  "industry",
];
const pool = [...developmentQuizV51.questions, ...additions];
const questions = ids.map((id, i) => {
  const question = pool.find((q) => q.question_id === id);
  if (!question) throw new Error("題目待補齊：" + id);
  return { ...structuredClone(question), display_order: i + 1 };
});
function levels(
  axis: "M" | "A",
  requirements: [string, number][],
): LevelRule[] {
  return requirements.map(([code, count]) => ({
    code,
    label: code + " 線上初步推定",
    description: "本次作答符合開發測試版 " + code + " 的逐階容錯條件",
    next:
      axis === "M"
        ? "可對照各階答題表現，回顧待補強的工作情境，再整理企劃與執行成果"
        : "可對照各階答題表現與自評經驗，整理交辦、驗收及可重複使用的工作方法",
    conditions: [
      {
        kind: "min_correct",
        question_ids: questions
          .filter((q) => q.axis === axis && q.level_tag === code)
          .map((q) => q.question_id),
        count,
      },
    ],
  }));
}
export const developmentQuizV6: QuizDefinition = {
  ...developmentQuizV51,
  version_id: "dev-2027-v6",
  rules_version: "dev-rules-v6",
  created_at: "2026-12-08T00:00:00+08:00",
  notice:
    "開發測試版。25 題，依各階客觀題的容錯門檻逐階判定，線上最高推定至 M2、A2。自評經驗與高階參考分開呈現，正式題目及門檻待作者確認",
  questions,
  rules: {
    M: {
      minimum_evidence: 1,
      levels: levels("M", [
        ["M0", 2],
        ["M1", 2],
        ["M2", 3],
      ]),
    },
    A: {
      minimum_evidence: 1,
      levels: levels("A", [
        ["A1", 2],
        ["A2", 2],
      ]),
    },
  },
};
