import { developmentQuiz } from "./development";
import type { PrivateQuestion, QuizDefinition } from "../worker/model";

// 本版本為情境與選項的開發測試資料，分級條件延用原測試規則
type Scenario = {
  question_id: string;
  prompt: string;
  choices: [string, string, string, string];
  correct: "a" | "b" | "c" | "d";
};

const scenarios: Scenario[] = [
  {
    question_id: "M01",
    prompt:
      "素材週一開始製作，設計需 3 個工作天，法務在設計定稿後再審 2 個工作天。兩階段依序進行，每天工作結束時交付，最早哪天能完成？",
    choices: ["週三", "週四", "週五", "下週一"],
    correct: "c",
  },
  {
    question_id: "M02",
    prompt:
      "同一筆已付款訂單的完成頁跨兩天共開啟 3 次，送出 3 次購買事件，訂單編號相同。報表要計算有效付款訂單數，應如何整理這 3 次事件？",
    choices: [
      "依訂單編號合併，計為 1 筆付款訂單",
      "依事件送出次數，計為 3 筆付款訂單",
      "依頁面重整次數，計為 2 筆付款訂單",
      "依事件收到日期，分別計入各日訂單",
    ],
    correct: "a",
  },
  {
    question_id: "M03",
    prompt:
      "甲、乙各有 10,000 次曝光。甲點擊率 3%、點擊後購買率 1%；乙點擊率 2.4%、點擊後購買率 2%。依上述比率估算訂單期望值，哪個組合正確？",
    choices: [
      "甲 3 筆，乙 2.4 筆",
      "甲 30 筆，乙 48 筆",
      "甲 300 筆，乙 240 筆",
      "甲 3 筆，乙 4.8 筆",
    ],
    correct: "d",
  },
  {
    question_id: "M04",
    prompt:
      "甲活動的訪客以舊客為主，乙活動以新客為主，兩者整體購買率有差距。你想排除新舊客比例的影響，應採哪種比較？",
    choices: [
      "將兩場活動的總訂單數除以各自總訪客數",
      "分別算出新舊客購買率，再用相同客群權重比較",
      "將兩場活動的新客訂單數除以各自總訪客數",
      "選出兩場購買率最高的客群，再比較該群的訂單數",
    ],
    correct: "b",
  },
  {
    question_id: "M05",
    prompt:
      "目標是取得 100 筆有效試用。甲每筆成本 150 元、量能充足；乙每筆 100 元、最多承接 60 筆。假設成本固定，哪個安排能達標且支出最低？",
    choices: [
      "甲 20 筆、乙 80 筆，支出 11,000 元",
      "甲 40 筆、乙 60 筆，支出 12,000 元",
      "甲 60 筆、乙 40 筆，支出 13,000 元",
      "甲 100 筆、乙 0 筆，支出 15,000 元",
    ],
    correct: "b",
  },
  {
    question_id: "M06",
    prompt:
      "每筆訂單實收 1,000 元，商品、物流及金流等變動成本合計 600 元。這次只計首單，扣除廣告費後每單至少要留下 150 元，平均每筆獲客廣告費上限是多少？",
    choices: ["400 元", "600 元", "150 元", "250 元"],
    correct: "d",
  },
  {
    question_id: "M07",
    prompt:
      "新素材推出時，同時更換折扣、受眾與投放日期，訂單增加了。下次要估計『素材本身』帶來的差異，應採哪種安排？",
    choices: [
      "同期隨機分流，兩組採相同折扣及受眾，分別用新舊素材",
      "同期隨機分流，新素材搭配新折扣，舊素材搭配原折扣",
      "維持總預算，先跑一週舊素材，再跑一週新素材並更換受眾",
      "維持折扣，新素材分配給新客，舊素材分配給既有客戶",
    ],
    correct: "a",
  },
  {
    question_id: "M08",
    prompt:
      "今天可用設計工時 8 小時。修結帳頁需 4 小時、預估貢獻 12,000 元；社群圖需 2 小時、貢獻 3,000 元；簡報需 6 小時、貢獻 5,000 元。任務可獨立安排、貢獻可加總，如何讓今日貢獻最大？",
    choices: [
      "安排結帳頁與簡報，合計 10 小時、17,000 元",
      "安排社群圖與簡報，合計 8 小時、8,000 元",
      "安排結帳頁與社群圖，合計 6 小時、15,000 元",
      "安排簡報，其餘工時保留，合計貢獻 5,000 元",
    ],
    correct: "c",
  },
  {
    question_id: "M09",
    prompt:
      "甲花廣告費 10,000 元，營收 40,000 元、毛利率 20%；乙同樣花 10,000 元，營收 30,000 元、毛利率 40%。以『營收 × 毛利率 − 廣告費』計算，兩案貢獻各是多少？",
    choices: [
      "甲 8,000 元，乙 12,000 元",
      "甲 30,000 元，乙 20,000 元",
      "甲 −2,000 元，乙 −4,000 元",
      "甲 −2,000 元，乙 2,000 元",
    ],
    correct: "d",
  },
  {
    question_id: "M10",
    prompt:
      "網站同期間付款營收為 100,000 元。廣告平台甲回報 80,000 元、乙回報 50,000 元，同一訂單可能被兩邊計入。總廣告費 30,000 元，以網站付款營收為準，整體營收／廣告費約是多少？",
    choices: ["4.33", "2.67", "3.33", "1.67"],
    correct: "c",
  },
  {
    question_id: "M11",
    prompt:
      "有 20,000 元預算，以每份 10,000 元配置。甲第一份預估淨貢獻 5,000 元，第二份再增加 1,000 元；乙第一份 3,500 元，第二份再增加 2,000 元。各份貢獻可加總，哪個配置的總貢獻最高？",
    choices: [
      "甲 2 份、乙 0 份，總貢獻 6,000 元",
      "甲 1 份、乙 1 份，總貢獻 8,500 元",
      "甲 0 份、乙 2 份，總貢獻 5,500 元",
      "甲 1 份、保留 1 份預算，總貢獻 5,000 元",
    ],
    correct: "b",
  },
  {
    question_id: "M12",
    prompt:
      "行銷按名單建立月份報表，業務按簽約月份，財務按收款月份。主管要追蹤『本月建立的名單最終收回多少錢』，應如何整併資料？",
    choices: [
      "依名單、訂單與收款識別碼串接，持續追蹤本月這批名單",
      "加總本月收款金額，除以本月建立名單數，按月持續比較",
      "加總本月簽約金額，視為本月名單的最終回收金額",
      "將三部門當月目標達成率平均，作為本月名單的回收表現",
    ],
    correct: "a",
  },
  {
    question_id: "A1",
    prompt:
      "你請 AI 摘要 20 份訪談，交付要求是『每條結論都能回到原句確認支持程度』。哪個驗收方式符合這項要求？",
    choices: [
      "確認摘要符合指定字數，再抽查兩句原文的語氣",
      "要求每條結論附信心分數，再採用分數最高的結論",
      "要求每條結論附訪談編號，確認這些訪談編號都存在",
      "要求每條結論附原文位置，逐條核對原句支持的內容",
    ],
    correct: "d",
  },
  {
    question_id: "A3",
    prompt:
      "一份提示語在品牌甲成功，換成品牌乙時，輸入資料與產出品質卻不一致。團隊要交給新同事重複使用，哪份方法包最能處理這個問題？",
    choices: [
      "原提示語、成功輸出與品牌甲的語氣指南",
      "輸入欄位、操作步驟、驗收範例與跨品牌試跑紀錄",
      "常用工具、模型版本與進階提示語清單",
      "角色設定、輸出格式、版面範本與成功案例",
    ],
    correct: "b",
  },
  {
    question_id: "A5",
    prompt:
      "AI 流程收到同一筆訂單的重送通知。需求是『同一訂單只建立一張任務單，失敗可重試』，哪種設計符合需求？",
    choices: [
      "每次通知產生新流水號，失敗時依新流水號重新建立任務單",
      "比較通知文字相似度，相似通知合併，隔天清空比對紀錄",
      "以訂單編號建立唯一紀錄，保存完成狀態，重試沿用同一編號",
      "依通知送達時間排序，依序建立任務單，失敗後再次排入佇列",
    ],
    correct: "c",
  },
  {
    question_id: "A7",
    prompt:
      "AI 報表流程已在本機試跑成功，接著要每天自動執行，讓值班同事能發現失敗並接手。哪份交接安排符合這項要求？",
    choices: [
      "固定排程與執行權限、失敗告警與負責人、重跑處理步驟",
      "固定排程與模型版本、成功輸出範例、提示語調整紀錄",
      "執行工具與操作錄影、輸出格式範本、同事自行查閱的日誌",
      "固定排程與輸入範本、每月彙整日誌、成功報表的存放位置",
    ],
    correct: "a",
  },
];

const selfReports = [
  {
    question_id: "A2",
    prompt: "在實際工作中，你交辦與驗收 AI 產出的經驗，最接近哪種情況？",
    yes: "曾自行訂出驗收條件，逐項檢查 AI 產出後交付實際工作",
    partial: "曾參與 AI 工作，驗收條件與最後判斷由其他同事處理",
  },
  {
    question_id: "A4",
    prompt: "你整理過的 AI 工作方法，目前最接近哪種狀態？",
    yes: "已整理輸入範本、步驟與驗收條件，並重複用於實際任務",
    partial: "已保存成功對話，重做任務時再整理當次輸入與操作步驟",
  },
  {
    question_id: "A6",
    prompt: "你將 AI 與其他工作步驟串接的實際經驗，最接近哪種情況？",
    yes: "曾建成持續使用的流程，處理輸入輸出、權限及失敗重試",
    partial: "曾完成流程試跑，例外處理與後續維護由其他同事處理",
  },
  {
    question_id: "A8",
    prompt: "你讓 AI 工作流程固定執行並維護的實際經驗，最接近哪種情況？",
    yes: "曾負責固定執行的流程，配置排程、告警及維護交接方式",
    partial: "曾將流程交付給其他同事，由對方安排上線與持續維護",
  },
];

const questions = developmentQuiz.questions.map((original): PrivateQuestion => {
  const scenario = scenarios.find(
    (s) => s.question_id === original.question_id,
  );
  if (scenario)
    return {
      ...structuredClone(original),
      prompt: `【測試題】${scenario.prompt}`,
      options: [
        ...scenario.choices.map((text, i) => ({
          option_id: String.fromCharCode(97 + i),
          text,
        })),
        { option_id: "unknown", text: "不知道", evidence: false },
      ],
      correct_option_id: scenario.correct,
    };
  const self = selfReports.find((s) => s.question_id === original.question_id);
  if (self)
    return {
      ...structuredClone(original),
      prompt: `【測試題】${self.prompt}`,
      options: [
        { option_id: "yes", text: self.yes },
        { option_id: "partial", text: self.partial },
        { option_id: "no_experience", text: "無相關經驗" },
        { option_id: "unknown", text: "目前無法確認", evidence: false },
      ],
    };
  return structuredClone(original);
});

export const developmentQuizV3: QuizDefinition = {
  ...structuredClone(developmentQuiz),
  version_id: "dev-2027-v3",
  rules_version: "dev-rules-v3",
  created_at: "2026-12-06T07:00:00Z",
  questions,
};
