import { developmentQuizV4 } from "./development-v4";
import { screeningLevels } from "../shared/screening";
import type {
  LevelRule,
  PrivateQuestion,
  QuizDefinition,
} from "../worker/model";

type Revision = {
  level?: string;
  competency?: string;
  paragraphs?: string[];
  choices?: string[];
};
const revisions: Record<string, Revision> = {
  M03: {
    competency: "操作技能",
    paragraphs: [
      "鞋店打算用已核定的廣告預算，讓第一次消費的人買下有現貨的黑色跑鞋。網站已能回傳付款事件，這個帳戶每週都有足夠的付款紀錄",
      "廣告上週有不少點擊，買家卻常落在全品項首頁，會員也反映看到新客限定優惠。哪種設定最貼近這次目標？",
    ],
    choices: [
      "讓系統尋找容易點擊的人，排除既有買家，連到黑色跑鞋頁",
      "以付款事件優化，對近一年買過的會員投放，連到新品頁",
      "以付款事件優化，排除既有買家，繼續連到全品項首頁",
      "以付款事件優化，排除既有買家，連到有現貨的黑色跑鞋頁",
    ],
  },
  M05: {
    paragraphs: [
      "單車店想讓通勤新手第一次帶車到店做安全檢查。本月有 3 萬元與 60 個預約名額。訪談發現，新手最擔心檢查後會被要求付費維修。店長已核准免費檢查，維修另行報價",
      "本月目標是用現有名額帶來最多首次實際到店的人。哪份活動企劃可以交給門市和投手直接執行，月底也能查出是否達標？",
    ],
    choices: [
      "鎖定通勤新手，列清免費項目與維修報價方式，花費上限三萬元，以預約頁瀏覽人次驗收",
      "向通勤新手說明免費項目與另行報價，預約頁只開六十個名額，依剩餘名額調整三萬元內投放，用到店核銷計算首訪人數及成本",
      "向舊會員推免費健檢，預約頁開六十個名額，三萬元內依空位調整，以到店核銷統計會員回訪",
      "主打免費健檢與另行報價，向通勤新手投放三萬元，用表單蒐集意願，月底以填表人數當作到店人數",
    ],
  },
  M08: { level: "M2" },
  M09: { level: "M0" },
  M10: { level: "M0" },
  M11: {
    paragraphs: [
      "餐具品牌考慮在百貨開第一個長期專櫃，租約三年。公司已有官網與經銷店。快閃八週的營收達標，但有些客人只是把原本會在官網或經銷店買的訂單移到現場",
      "董事會要用有限的年度投資預算決定是否簽約。你負責提出行銷投資方案，哪種做法最能判斷公司整體是否值得長期投入？",
    ],
    choices: [
      "把快閃八週的專櫃營收換算成年營收，超過專櫃租金就簽三年約，同步調高門市目標",
      "用相近商圈對照各通路合計多出的毛利，扣租金、人力與營運費，和其他年度投資比較，再訂簽約及複查條件",
      "依專櫃新增會員數估算未來三年的專櫃營收，先簽長約，季末再檢查官網會員移轉比例",
      "比較專櫃與官網的單筆毛利，選單筆較高的通路投入年度預算，續約時再看整體收益",
    ],
  },
  M12: {
    level: "M3",
    competency: "管理運營",
    paragraphs: [
      "冷氣維修廣告由行銷接預約，客服收訂金，區域主管排師傅。北、南區每筆付訂的廣告成本接近，南區卻常因師傅沒有空檔而退款。主管授權你調整兩區預算與預約流程，目標是讓同樣費用帶來更多實際完工",
      "下週要採哪一套做法，才能讓投手、客服和師傅依同一目標調整？",
    ],
    choices: [
      "由區域主管確認可接單時段，客服只開放可履約名額，按區核對退款與完工，再依每件完工的廣告成本調預算",
      "兩區依每筆付訂成本分配預算，客服統一在三天內協調改期，月底比較付訂總數",
      "兩區先平均投放，客服改用同一套訂金說明，月底看南區來電轉預約比例有沒有提升",
      "先把南區的投放全部移到北區，月底以北區預約人數增加量決定次月預算",
    ],
  },
  A7: {
    paragraphs: [
      "連鎖商店有兩家門市試用 AI 整理檔期價目表。兩週內排程都成功，但店員有時仍從舊群組拿表。營運主管要決定下月是否擴到其餘門市，目標是讓店員開店前拿到正確版本，促銷出錯時也有人能接手",
      "你要交哪一份試辦結果與擴店安排，才足以讓主管做決定？",
    ],
    choices: [
      "核對店員實際使用版本、準時率與錯價，指派營運負責人及備援，約定達標才分批擴店",
      "統計每天產出了幾份價目表，確認排程成功並增加運算額度，再一次開放全部門市",
      "請兩位店長比較新舊表單的版面，留存偏好與教學影片，再由各店自行決定用哪一版",
      "記錄人工排版省下的工時與系統費用，若有節省就先擴店，出錯時各店自行通報",
    ],
  },
  A8: {
    paragraphs: [
      "回想一套已有人固定使用的 AI 流程，例如門市每天取用價目表或客服每週更新回覆。請想一個能說明誰使用、誰處理問題，以及如何判斷值得繼續用的實例",
      "從導入到持續使用，你本人實際負責哪些工作？",
    ],
    choices: [
      "我負責導入或接手，與使用者確認目標、分工和備案，再用實際採用及交付成效決定是否繼續或擴大",
      "我負責排程、抽查或處理異常，導入範圍和成效由其他同事確認",
      "我用過單件工具，目前正累積參與團隊部署的經驗",
      "目前想不起具體例子，這題選擇略過",
    ],
  },
};
const questions: PrivateQuestion[] = developmentQuizV4.questions.map(
  (original) => {
    const q = structuredClone(original);
    const edit = revisions[q.question_id];
    if (edit?.level) q.level_tag = edit.level;
    if (edit?.competency) q.competency_tag = edit.competency;
    if (edit?.paragraphs)
      q.prompt = "【測試題】" + edit.paragraphs.join("\n\n");
    edit?.choices?.forEach((text, i) => {
      q.options[i].text = text;
    });
    return q;
  },
);
const order = ["M0", "M1", "M2", "M3", "M4", "A1", "A2", "A3", "A4", ""];
questions.sort(
  (a, b) => order.indexOf(a.level_tag) - order.indexOf(b.level_tag),
);
questions.forEach((q, i) => {
  q.display_order = i + 1;
});

function levels(axis: "M" | "A"): LevelRule[] {
  return screeningLevels[axis].map((code) => {
    const items = questions.filter((q) => q.level_tag === code);
    const ids = items
      .filter((q) => q.type === "objective")
      .map((q) => q.question_id);
    return {
      code,
      label: code + " 線上初步推定",
      description: "本次作答符合開發測試版 " + code + " 的逐階條件",
      next:
        axis === "M"
          ? "可整理一份你負責的企劃，說明目標、資源取捨與實際成效"
          : "可保留工作範例、驗收紀錄及使用回饋，對照自己的實作經驗",
      conditions: [
        { kind: "min_correct", question_ids: ids, count: ids.length },
        ...items
          .filter((q) => q.type === "self_report")
          .map((q) => ({
            kind: "answer_in" as const,
            question_id: q.question_id,
            option_ids: ["yes"],
          })),
      ],
    };
  });
}
export const developmentQuizV5: QuizDefinition = {
  ...developmentQuizV4,
  version_id: "dev-2027-v5",
  rules_version: "dev-rules-v5",
  created_at: "2026-12-07T00:00:00+08:00",
  notice:
    "開發測試版。線上最高推定至 M2、A2，高階情境與經驗自評供學習及逐題研究使用。正式題目與門檻待作者確認",
  questions,
  rules: {
    M: { minimum_evidence: 1, levels: levels("M") },
    A: { minimum_evidence: 1, levels: levels("A") },
  },
};
