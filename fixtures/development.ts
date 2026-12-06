import type {
  QuizDefinition,
  PrivateQuestion,
  LevelRule,
} from "../worker/model";

// 本檔僅供開發測試；級別門檻與題目都等待作者核准
const mPrompts = [
  [
    "管理運營",
    "M0",
    "專案啟動時，測試案例要求先確認哪一項？",
    "確認目標與交付內容",
    "先增加工作項目",
  ],
  [
    "操作技能",
    "M0",
    "測試案例中，上線前哪個動作有助於確認連結可用？",
    "實際開啟目標頁面",
    "只看檔案名稱",
  ],
  [
    "操作技能",
    "M1",
    "測試案例希望比較兩份素材，哪個安排較容易比較？",
    "先設定一致的比較條件",
    "同時更換所有條件",
  ],
  [
    "數據分析",
    "M1",
    "測試報表的數據欄位留白時，第一步應做什麼？",
    "確認資料是否已取得",
    "直接把留白填成零",
  ],
  [
    "管理運營",
    "M2",
    "測試案例要排定企劃工作，哪個資訊應先確認？",
    "目標、對象與資源",
    "簡報的背景顏色",
  ],
  [
    "財務知識",
    "M2",
    "測試案例要估計活動成本，應納入什麼？",
    "案例列出的相關費用",
    "只列廣告費",
  ],
  [
    "數據分析",
    "M2",
    "測試報表要比較兩段期間，先確認什麼？",
    "期間長度與指標定義",
    "圖表顏色是否相同",
  ],
  [
    "管理運營",
    "M3",
    "測試案例中，團隊任務有相依關係時如何安排？",
    "確認先後順序與負責人",
    "只依文件檔名排序",
  ],
  [
    "財務知識",
    "M3",
    "測試案例要檢查預算使用，應比較什麼？",
    "已列支出與可用預算",
    "只看素材數量",
  ],
  [
    "數據分析",
    "M3",
    "測試案例看到成效變化時，先做哪一步？",
    "查核資料與同期變更",
    "直接指定單一原因",
  ],
  [
    "財務知識",
    "M4",
    "測試案例評估資源配置時，應一併查看什麼？",
    "目標、成本與限制條件",
    "只比較版面大小",
  ],
  [
    "管理運營",
    "M4",
    "測試案例要跨部門協作，應先對齊什麼？",
    "共同目標、責任與交付",
    "各自使用的檔名",
  ],
];
const questions: PrivateQuestion[] = mPrompts.map(
  ([tag, level, prompt, a, b], i) => ({
    question_id: `M${String(i + 1).padStart(2, "0")}`,
    axis: "M",
    type: "objective",
    prompt: `【測試題】${prompt}`,
    competency_tag: tag,
    level_tag: level,
    display_order: i + 1,
    options: [
      { option_id: "a", text: a },
      { option_id: "b", text: b },
      { option_id: "unknown", text: "不知道", evidence: false },
    ],
    correct_option_id: "a",
  }),
);
const aTags = ["交辦驗收", "方法整理", "系統建構", "實際部署"];
const aPrompts = [
  "測試案例要請 AI 整理資料，交辦內容應包含什麼？",
  "測試案例要重複使用已確認的方法，應整理什麼？",
  "測試案例要串接工作步驟，應先確認什麼？",
  "測試案例要讓工作流程持續執行，應安排什麼？",
];
const aCorrect = [
  "輸入資料、目標與驗收條件",
  "可重複操作的步驟與範例",
  "各步驟的輸入、輸出與權限",
  "執行環境、監看與人工處理方式",
];
aTags.forEach((tag, i) => {
  questions.push({
    question_id: `A${i * 2 + 1}`,
    axis: "A",
    type: "objective",
    prompt: `【測試題】${aPrompts[i]}`,
    competency_tag: tag,
    level_tag: `A${i + 1}`,
    display_order: 13 + i * 2,
    options: [
      { option_id: "a", text: aCorrect[i] },
      { option_id: "b", text: "直接沿用尚待確認的設定" },
      { option_id: "unknown", text: "不知道", evidence: false },
    ],
    correct_option_id: "a",
  });
  questions.push({
    question_id: `A${i * 2 + 2}`,
    axis: "A",
    type: "self_report",
    prompt: `【測試題】你是否曾在工作中進行「${tag}」？`,
    competency_tag: tag,
    level_tag: `A${i + 1}`,
    display_order: 14 + i * 2,
    options: [
      { option_id: "yes", text: "有相關工作經驗" },
      { option_id: "no_experience", text: "無相關經驗" },
      { option_id: "unknown", text: "目前無法確認", evidence: false },
    ],
  });
});
const backgrounds = [
  [
    "role",
    "【測試選項】目前較接近你的職務是？",
    [
      "行銷執行（測試）",
      "行銷企劃（測試）",
      "團隊管理（測試）",
      "其他／暫不提供",
    ],
  ],
  [
    "experience",
    "【測試選項】你的行銷工作年資是？",
    ["未滿 1 年（測試）", "1–3 年（測試）", "4 年以上（測試）", "暫不提供"],
  ],
  [
    "industry",
    "【測試選項】目前較接近你的產業是？",
    [
      "品牌／零售（測試）",
      "服務／代理商（測試）",
      "其他產業（測試）",
      "暫不提供",
    ],
  ],
] as const;
backgrounds.forEach(([id, prompt, options], i) =>
  questions.push({
    question_id: id,
    axis: "background",
    type: "background",
    prompt,
    options: options.map((text, j) => ({ option_id: `${id}_${j + 1}`, text })),
    competency_tag: id,
    level_tag: "",
    display_order: 21 + i,
  }),
);
const mLevels = ["M0", "M1", "M2", "M3", "M4"].map((code): LevelRule => ({
  code,
  label: `${code} 測試定位`,
  description: `本次作答符合測試版本 ${code} 與前級的示意條件`,
  next:
    code === "M4"
      ? "可回顧本次情境判斷，正式成長建議待題庫確認後提供"
      : "可回顧下一階段的情境判斷，正式成長建議待題庫確認後提供",
  conditions: [
    {
      kind: "min_correct",
      question_ids: questions
        .filter((q) => q.axis === "M" && q.level_tag === code)
        .map((q) => q.question_id),
      count: questions.filter((q) => q.axis === "M" && q.level_tag === code)
        .length,
    },
  ],
}));
const aLevels = ["A1", "A2", "A3", "A4"].map((code, i): LevelRule => ({
  code,
  label: `${code} 測試定位`,
  description: `本次情境判斷與自評經驗符合測試版本 ${code} 及前級的示意條件；自評經驗由填答者提供`,
  next: "可回顧情境判斷與工作經驗，正式成長建議待題庫確認後提供",
  conditions: [
    { kind: "min_correct", question_ids: [`A${i * 2 + 1}`], count: 1 },
    { kind: "answer_in", question_id: `A${i * 2 + 2}`, option_ids: ["yes"] },
  ],
}));
export const developmentQuiz: QuizDefinition = {
  version_id: "dev-2027-v1",
  rules_version: "dev-rules-v1",
  status: "development",
  development: true,
  approved: false,
  title: "2027 行銷人戰力測驗",
  created_at: "2026-12-06T00:00:00Z",
  notice:
    "目前為開發測試版，題目、背景選項、分級與結果文案均供功能驗收，正式內容待作者確認。測試紀錄僅供開發驗證",
  questions,
  rules: {
    M: { minimum_evidence: 1, levels: mLevels },
    A: { minimum_evidence: 1, levels: aLevels },
  },
};
export const draftQuiz: QuizDefinition = {
  ...structuredClone(developmentQuiz),
  version_id: "dev-2027-v2",
  rules_version: "dev-rules-v2",
  status: "draft",
  created_at: "2026-12-06T00:01:00Z",
};
