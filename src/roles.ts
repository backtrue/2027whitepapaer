import manifest from "../design/roles-v1/characters.json";
import type { QuizResult } from "../shared/types";

export type Skill = { title: string; detail: string };
export type SkillStage = { code: string; label: string; skills: Skill[] };
export type MarketingRole = {
  code: string;
  M: string;
  A: string;
  name: string;
  family: string;
  accent: string;
  row: number;
  column: number;
  summary: string;
  marketingStages: SkillStage[];
  aiStages: SkillStage[];
};

export const marketingStages: SkillStage[] = [
  {
    code: "M0",
    label: "基礎執行級",
    skills: [
      {
        title: "問清楚要交什麼",
        detail:
          "接到工作時，確認用途、交付內容、期限與還缺哪些資料，整理成一份能逐項完成的任務清單",
      },
      {
        title: "照步驟完成並檢查",
        detail:
          "依工作步驟準備資料與素材，交付前實際打開檔案與連結，核對內容、格式和指定版本",
      },
      {
        title: "分清預算與花費",
        detail:
          "分清楚原本可用的預算、已經花掉的費用與剩餘金額，依團隊約定的方式記錄每筆支出",
      },
      {
        title: "確認資料看的是什麼",
        detail:
          "使用表格或報表前，先確認資料來自哪裡、涵蓋哪段時間、數字單位是什麼，並標出需要補齊的欄位",
      },
    ],
  },
  {
    code: "M1",
    label: "成效投放級",
    skills: [
      {
        title: "安排投放與調整",
        detail:
          "依活動目標安排受眾、素材、預算與投放時間，記下每次調整的內容，再對照後續成效",
      },
      {
        title: "核對廣告與轉換追蹤",
        detail:
          "上線前檢查活動設定與目標頁面，實際測試點擊、填表或購買等行為，確認追蹤紀錄對得上",
      },
      {
        title: "算清楚每筆成效成本",
        detail:
          "依同一套定義計算點擊與獲客成本，分開看營收、廣告支出及其他成本，說清楚活動留下多少貢獻",
      },
      {
        title: "找出成效卡在哪一段",
        detail:
          "沿曝光、點擊到成交逐段比較，判斷差異出現在哪裡，再提出能用後續資料檢查的調整方向",
      },
    ],
  },
  {
    code: "M2",
    label: "整合企劃級",
    skills: [
      {
        title: "把想法寫成可執行的企劃",
        detail:
          "寫清楚要達成的目標、溝通對象、所需資源、執行時間與成果檢查方式，讓接手的人知道怎麼做",
      },
      {
        title: "讓訊息與管道配合",
        detail:
          "依受眾接觸品牌的方式，安排核心訊息、素材形式與溝通管道，列出每個環節要交付的內容",
      },
      {
        title: "估算投入與回收",
        detail:
          "列出專案成本、預估回收的依據與執行限制，說明方案需要多少資源，以及哪些假設會影響預估貢獻",
      },
      {
        title: "事前決定如何驗證",
        detail:
          "執行前先約定要看哪些指標、和什麼比較、如何判讀結果，讓企劃中的假設有機會被實際資料驗證",
      },
    ],
  },
  {
    code: "M3",
    label: "團隊管理級",
    skills: [
      {
        title: "分配工作與協作責任",
        detail:
          "依事情的優先順序與團隊可投入的人力分工，釐清哪些工作要先完成，以及跨部門交接由誰負責",
      },
      {
        title: "讓團隊用同一套流程",
        detail:
          "把操作步驟、工具用途、檢查時機與交接方式寫清楚，讓不同成員知道自己在哪一步接手、交出什麼",
      },
      {
        title: "安排團隊的預算",
        detail:
          "一起比較各專案需要的人力、費用、執行限制與預估貢獻，再決定團隊預算如何分配",
      },
      {
        title: "用共同依據討論成效",
        detail:
          "確認大家看的指標定義、資料來源、期間與樣本範圍一致，再討論成效差異與下一步調整",
      },
    ],
  },
  {
    code: "M4",
    label: "策略決策級",
    skills: [
      {
        title: "決定行銷優先順序",
        detail:
          "從營運目標出發，決定優先服務哪些客群、投入哪些行銷資源，說明選擇的依據與取捨",
      },
      {
        title: "銜接跨部門工作",
        detail:
          "釐清行銷、業務、產品與服務各自負責的成果，以及彼此需要交換的資料，讓日常合作有清楚的分工",
      },
      {
        title: "分配短期與長期資源",
        detail:
          "比較不同方案的投入、額外帶來的貢獻與限制，安排當期活動和長期建設各自需要的資源",
      },
      {
        title: "用結果修正策略",
        detail:
          "把原先的策略假設和實際結果放在一起檢視，依查得到來源的資料調整方向、方案組合與投入",
      },
    ],
  },
];

export const aiStages: SkillStage[] = [
  {
    code: "A1",
    label: "任務應用級",
    skills: [
      {
        title: "把 AI 任務交代清楚",
        detail:
          "提供可使用的資料，說明要完成的工作、限制與希望的呈現方式，並事先訂好成果要檢查哪些內容",
      },
      {
        title: "核對 AI 的事實與數字",
        detail:
          "拿 AI 產出的內容回頭比對原始資料，檢查事實、數字與推論的依據，再依任務要求確認成果",
      },
      {
        title: "決定成果能否採用",
        detail:
          "確認資料可以怎麼使用、哪些地方要由人判斷，再決定檢查過的 AI 成果如何放進實際工作",
      },
    ],
  },
  {
    code: "A2",
    label: "方法設計級",
    skills: [
      {
        title: "整理可重複的工作方法",
        detail:
          "把一項工作需要的資料、操作步驟、預期成果與檢查方式整理下來，下一次可以按同一套方法執行",
      },
      {
        title: "做出可替換資料的範本",
        detail:
          "在範本中標出每次要更換的資料，附上範例與使用條件，讓下一個任務能沿用，也能按需要調整",
      },
      {
        title: "換個情境再試一次",
        detail:
          "換一份資料、品牌或任務試用同一套方法，記下需要調整的地方，再更新步驟與範例",
      },
    ],
  },
  {
    code: "A3",
    label: "系統建構級",
    skills: [
      {
        title: "讓不同工作步驟接得起來",
        detail:
          "說清楚每一步接收什麼資料、產出什麼內容、使用哪種格式，再依順序串成能重複執行的流程",
      },
      {
        title: "設定資料與工具的使用權限",
        detail:
          "確認每一步會用到的資料來源、允許的使用範圍與工具權限，讓流程按約定存取需要的資訊",
      },
      {
        title: "安排失敗後如何處理",
        detail:
          "辨識失敗與重複執行的情況，留下處理紀錄，安排重試及人工接手的步驟，讓問題能被追查",
      },
    ],
  },
  {
    code: "A4",
    label: "部署維運級",
    skills: [
      {
        title: "讓流程依排程執行",
        detail:
          "把流程放進實際執行環境，設定排程、啟動條件與必要參數，讓工作能按指定方式持續執行",
      },
      {
        title: "發現異常並恢復工作",
        detail:
          "安排執行狀態監看、失敗通知與負責人，寫清楚異常發生後如何檢查、重跑及恢復工作",
      },
      {
        title: "讓下一個人能接手維護",
        detail:
          "整理使用中的版本、相依工具、變更紀錄與維護責任，讓接手的人知道系統怎麼運作、出了問題找誰",
      },
    ],
  },
];

export function levelTitle(code: string): string {
  const stage =
    marketingStages.find((stage) => stage.code === code) ??
    aiStages.find((stage) => stage.code === code);
  return stage ? `${code} ${stage.label}` : code;
}

const summaries: Record<string, string> = {
  M0A1: "拿到交辦事項後，先問清楚要交什麼、何時完成，再用 AI 協助整理資料與文字。交付前逐項核對，讓成果符合原先的要求",
  M0A2: "面對反覆出現的工作，把好用的指令、資料欄位與檢查清單存成範本。換一份資料時沿用同一套步驟，再按任務需要調整並確認成果",
  M0A3: "把收資料、整理內容與檢查結果接成一條工作流程。每一步都說清楚接收和交出什麼，日常任務便有可重複執行的做法",
  M0A4: "固定要做的工作有了排程，也有失敗通知、重跑與交接安排。關注每次任務是否順利完成，讓日常流程持續運作",
  M1A1: "沿著曝光、點擊到成交追查成效差異，用 AI 協助整理素材與報表。每一項判斷都回到活動目標、成本與原始資料，找出值得驗證的調整方向",
  M1A2: "當素材、受眾與報表反覆更換，把好用的做法整理成範本。保留每次比較的條件與檢查方式，讓投放調整有前後可對照的紀錄",
  M1A3: "把投放資料、素材整理與成效檢查串成工作系統。各步驟的資料格式、交付內容與負責人都有清楚安排，調整活動時能順著流程找到依據",
  M1A4: "照顧持續運作的投放工作流程，掌握執行狀態與異常通知。發生問題時，有明確的人員接手、檢查和恢復工作",
  M2A1: "先釐清活動目標、受眾與可用資源，再用 AI 協助發展構想與整理研究。由企劃判斷哪些內容值得採用，把想法寫成可執行、可檢查的方案",
  M2A2: "把研究、訊息與內容安排連成一套企劃方法，再整理成可替換資料的範本。面對不同品牌與任務，沿用已驗證的步驟，也留下調整的空間",
  M2A3: "把企劃工作拆成可以接續的步驟，將資料整理、內容產製與檢查組成系統。每一段都有清楚的輸入與成果，讓企劃思路能落實到工作流程",
  M2A4: "把企劃流程帶進日常執行，安排內容工作、排程、監看與交接。持續留意產出是否符合企劃要求，讓規劃有人執行，也有人維護",
  M3A1: "把團隊目標拆成分工與交付安排，說清楚優先順序、責任與驗收方式。成員運用 AI 支援各自工作，團隊依共同依據檢查成果與成效",
  M3A2: "把團隊合作中有效的做法整理成共用範本，讓交辦、檢查與交接有一致依據。不同成員接手同類任務時，能看懂方法，也知道何時需要調整",
  M3A3: "把跨部門工作接成完整流程，釐清每一步的資料、權限、責任與例外處理。讓工具之間接得起來，也讓團隊知道在哪裡交接、出了問題由誰處理",
  M3A4: "管理團隊每天使用的 AI 工作流程，安排部署、監看與維護責任。除了掌握系統狀態，也照顧異常處理與交接，讓流程能持續服務團隊工作",
  M4A1: "從營運目標決定行銷方向、客群與資源優先順序，用 AI 協助彙整決策資訊。重要選擇回到可查證的資料，說清楚投入的理由與取捨",
  M4A2: "比較不同成長方案的投入、預估貢獻與執行限制，把分析方法整理成可反覆使用的範本。持續用實際結果檢查原先的假設，再調整資源配置",
  M4A3: "把策略、資料與跨部門流程連成工作系統，釐清資訊從哪裡來、在哪裡形成決策。用清楚的交付與責任安排，讓系統支持行銷方向的落實",
  M4A4: "同時掌握行銷方向、資源配置與 AI 系統的運作責任。把部署、監看及維護納入跨部門安排，讓工作系統隨策略調整，也有人持續負責",
};

export const roles: MarketingRole[] = manifest.characters.map((character) => {
  const row = Number(character.M.slice(1)),
    column = Number(character.A.slice(1)) - 1;
  return {
    code: character.code,
    M: character.M,
    A: character.A,
    name: character.name,
    family: character.family,
    accent: character.accent,
    row,
    column,
    summary: summaries[character.code],
    marketingStages: marketingStages.slice(0, row + 1),
    aiStages: aiStages.slice(0, column + 1),
  };
});
export function getRole(code: string): MarketingRole | undefined {
  return roles.find((role) => role.code === code);
}
export function rolePath(role: Pick<MarketingRole, "code">): string {
  return `/roles/${role.code}`;
}
export function getResultRole(result: QuizResult): MarketingRole | undefined {
  if (
    result.M.status !== "qualified" ||
    result.A.status !== "qualified" ||
    !result.position ||
    result.position.M !== result.M.level ||
    result.position.A !== result.A.level
  )
    return undefined;
  return getRole(`${result.position.M}${result.position.A}`);
}
export function resolveRoleRoute(
  path: string,
):
  | { kind: "index" }
  | { kind: "detail"; role: MarketingRole }
  | { kind: "missing" }
  | null {
  if (path === "/roles" || path === "/roles/") return { kind: "index" };
  if (!path.startsWith("/roles/")) return null;
  const match = path.match(/^\/roles\/(M[0-4]A[1-4])\/?$/);
  const role = match ? getRole(match[1]) : undefined;
  return role ? { kind: "detail", role } : { kind: "missing" };
}
