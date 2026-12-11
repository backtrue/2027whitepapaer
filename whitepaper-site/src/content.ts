import chapterData from "../content/chapter-summaries.json";
import sourceData from "../content/research-sources.json";
import characterData from "../content/characters.json";
import literatureData from "../content/literature-reviews.json";
export type ResearchContext = {
  number: number;
  citation: string;
  type: string;
  scope: string;
  locator: string;
};
export type ChapterLiterature = {
  id: string;
  topic: string;
  paragraphs: { text: string; sources: number[] }[];
};
export const researchContexts = literatureData.sources as ResearchContext[];
export const literatureReviews = literatureData.chapters as ChapterLiterature[];
export type ChapterSummary = {
  id: string;
  title: string;
  description: string;
  intro: string;
  keyPoints: string[];
  pdfDetails: string;
  insight: string;
  sections: { heading: string; paragraphs: string[] }[];
  diagram: {
    kind: "comparison" | "sequence" | "levels" | "matrix" | "choices";
    title: string;
    sourceFigures: number[];
    items: { code?: string; label: string; detail: string }[];
    note: string;
  };
  application: string;
};
export const chapters = chapterData as ChapterSummary[];
export const researchSources = sourceData as { number: number; title: string; url: string }[];
export const chapterDescriptions = [
  "從獲客、交易與獲利，重新理解人才的貢獻",
  "拆開工作節點，讓 AI 執行與人的判斷接得起來",
  "用四大共同職能，辨認能承擔的專業責任",
  "從單次交付到方法、系統與企業部署",
  "將資深經驗整理成可交接、可驗證的方法",
  "讓懂生意的人，與懂系統的人一起完成工作",
  "把招募、培訓、績效與授權接回真實工作",
  "從一個可驗收的試點，建立持續改善的能力",
];
type Character = {
  code: string;
  M: string;
  A: string;
  name: string;
  family: string;
  accent: string;
  prop_and_pose: string;
  axis_label: string;
};
export const characters = (
  Array.isArray(characterData)
    ? characterData
    : (characterData as unknown as { characters: Character[] }).characters
) as Character[];
export const mLevels = [
  {
    code: "M0",
    name: "基礎工作者",
    detail: "在明確指導下完成資料整理、基本核對與指定執行",
  },
  {
    code: "M1",
    name: "投手",
    detail: "讓核准預算與投放策略正確落地，核對追蹤並診斷異常",
  },
  {
    code: "M2",
    name: "企劃",
    detail: "整合商品、受眾、頁面與預算，形成可執行的完整活動",
  },
  {
    code: "M3",
    name: "行銷經理",
    detail: "整合產品、通路、會員經營與損益，協調跨部門決策",
  },
  {
    code: "M4",
    name: "行銷總監",
    detail: "統整公司行銷策略、投資配置、人才與跨部門責任",
  },
];
export const aLevels = [
  {
    code: "A1",
    name: "一般使用者",
    detail: "交辦真實任務，核對資料、說明修正並把關最終交付",
  },
  {
    code: "A2",
    name: "進階使用者",
    detail: "把反覆工作整理成方法，換情境驗證並穩定重用",
  },
  {
    code: "A3",
    name: "系統建構者",
    detail: "串接資料、方法、工具與權限，測試正常與異常情境",
  },
  {
    code: "A4",
    name: "工作部署者",
    detail: "推動團隊實際採用，承接訓練、異常與持續維護",
  },
];
const QUIZ_ORIGIN = "https://quiz.thinkwithblack.com/";

/** 測驗站首頁。路徑請改用 quizLink，避免把導流參數黏在路徑前面。 */
export const quizUrl = QUIZ_ORIGIN;

/**
 * 連到測驗站的網址。
 * 來源與媒介固定為白皮書導流，campaign 用來區分首頁、頁尾或角色。
 */
export function quizLink(path = "", campaign = "site"): string {
  const url = new URL(path.replace(/^\//, ""), QUIZ_ORIGIN);
  url.searchParams.set("utm_source", "whitepaper");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", campaign);
  const content = path.replace(/^\//, "").replaceAll("/", "-");
  if (content) url.searchParams.set("utm_content", content);
  return url.href;
}
