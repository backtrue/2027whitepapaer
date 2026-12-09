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
        title: "確認任務與交付",
        detail: "將工作目的、交付內容、期限與待釐清事項整理成可確認的任務清單",
      },
      {
        title: "依步驟完成工作",
        detail: "依操作清單準備資料與素材，交付前核對內容、格式與連結",
      },
      {
        title: "讀懂基本費用",
        detail: "辨識預算、已發生費用與剩餘金額，依共同定義留下紀錄",
      },
      {
        title: "核對資料來源",
        detail: "確認資料期間、單位與欄位意義，清楚標示待補的資料",
      },
    ],
  },
  {
    code: "M1",
    label: "成效投放級",
    skills: [
      {
        title: "管理投放節奏",
        detail: "依既定目標安排受眾、素材、預算與時程，持續記錄調整及成效",
      },
      {
        title: "完成投放與事件檢查",
        detail: "核對活動設定、目標頁面及事件紀錄，確認資料能對應實際行為",
      },
      {
        title: "計算投放單位成本",
        detail: "依定義計算點擊與獲客成本，分別判讀營收、成本及貢獻",
      },
      {
        title: "分解成效問題",
        detail: "沿曝光、點擊到成交檢查差異，提出可透過後續資料驗證的調整假設",
      },
    ],
  },
  {
    code: "M2",
    label: "整合企劃級",
    skills: [
      {
        title: "形成完整企劃",
        detail: "將目標、對象、資源、時程與驗收方式整理成可執行的企劃",
      },
      {
        title: "整合內容與管道",
        detail: "把核心訊息、素材形式與接觸管道對齊，形成明確的工作與交付安排",
      },
      {
        title: "估計專案投入與回收",
        detail: "列出成本、回收假設與限制條件，說明方案所需資源及預估貢獻",
      },
      {
        title: "設計驗證方式",
        detail: "在執行前定義指標、比較條件與判讀方式，留下檢驗企劃假設的依據",
      },
    ],
  },
  {
    code: "M3",
    label: "團隊管理級",
    skills: [
      {
        title: "安排團隊與協作",
        detail: "依優先順序與量能分配責任，處理工作相依關係與跨部門交付",
      },
      {
        title: "建立共用工作流程",
        detail:
          "整理操作步驟、工具分工、檢查點與交接方式，讓團隊依一致流程協作",
      },
      {
        title: "分配團隊預算",
        detail: "比較不同專案的資源需求、限制與預估貢獻，安排可執行的預算配置",
      },
      {
        title: "建立共同成效判讀",
        detail: "對齊指標、來源、期間與樣本範圍，讓團隊能依同一組依據討論調整",
      },
    ],
  },
  {
    code: "M4",
    label: "策略決策級",
    skills: [
      {
        title: "設定行銷方向",
        detail: "連結營運目標、客群選擇與行銷資源，說明策略的優先順序及取捨",
      },
      {
        title: "設計跨部門運作",
        detail:
          "對齊行銷、業務、產品與服務的責任及資料銜接，形成可持續運作的安排",
      },
      {
        title: "配置成長資源",
        detail:
          "以投入、增量貢獻與限制條件比較方案，安排短期執行及長期建設的資源",
      },
      {
        title: "校準策略與決策",
        detail: "檢視策略假設與實際結果，依可追溯的資料調整方向、組合與投入",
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
        title: "交辦清楚的 AI 任務",
        detail: "提供可用資料、工作目標、限制與輸出格式，讓交辦內容具體可檢查",
      },
      {
        title: "核對 AI 產出的依據",
        detail: "回到原始資料檢查事實、數字與支持程度，依事前條件驗收產出",
      },
      {
        title: "保留工作判斷",
        detail: "確認資訊的使用範圍與人工負責環節，再將檢查後的產出用於工作",
      },
    ],
  },
  {
    code: "A2",
    label: "方法設計級",
    skills: [
      {
        title: "把有效做法整理成方法",
        detail:
          "整理一項工作的輸入、操作步驟、輸出與檢查點，形成可重複採用的做法",
      },
      {
        title: "維護可重複使用的模板",
        detail:
          "保留可替換的資料欄位、範例與使用條件，讓下一次任務能沿用並調整",
      },
      {
        title: "跨情境試用與修訂",
        detail:
          "以不同資料、品牌或任務檢查方法的適用情況，依結果更新步驟及範例",
      },
    ],
  },
  {
    code: "A3",
    label: "系統建構級",
    skills: [
      {
        title: "串接工作步驟",
        detail:
          "定義各模組的輸入、輸出、資料格式與順序，組成可重複執行的工作流程",
      },
      {
        title: "安排資料與工具權限",
        detail:
          "確認各步驟的資料來源、使用範圍與工具存取權限，讓流程依既定邊界運作",
      },
      {
        title: "處理例外與重試",
        detail:
          "設計失敗狀態、重複工作辨識、紀錄與人工處理步驟，讓流程具備可追查的處理方式",
      },
    ],
  },
  {
    code: "A4",
    label: "部署維運級",
    skills: [
      {
        title: "部署實際工作流程",
        detail: "在執行環境安排流程、排程與必要設定，讓工作依指定條件持續執行",
      },
      {
        title: "監看與維持運作",
        detail:
          "安排執行監看、失敗告警、負責人與重跑步驟，讓異常能被發現及處理",
      },
      {
        title: "完成維護與交接",
        detail:
          "整理版本、依賴、變更與維護責任，讓接手者掌握持續運作所需的資訊",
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
  M0A1: "將交辦事項整理清楚，運用 AI 協助處理資料與文字，依清單檢查後完成交付",
  M0A2: "把重複任務整理成自己的 AI 範本與操作步驟，讓每次執行都有清楚的起點與檢查方式",
  M0A3: "以日常執行工作為範圍，將資料整理、產出與檢查串成可重複運作的流程",
  M0A4: "讓固定的日常任務依排程執行，安排告警、重跑與交接，照顧工作持續運作的細節",
  M1A1: "在投放工作中運用 AI 整理素材與資料，將產出放回目標、成本與成效脈絡檢查",
  M1A2: "把素材、受眾與報表的工作方法整理成模板，保留比較條件與檢查方式，反覆修訂投放做法",
  M1A3: "將投放資料、素材整理與成效檢查串成系統，讓各步驟的輸入、輸出與責任清楚銜接",
  M1A4: "讓投放相關的工作流程持續執行，以監看、告警與人工接手安排支持日常操作",
  M2A1: "從目標、對象與資源形成企劃，運用 AI 協助整理構想，並由企劃判斷把關內容與依據",
  M2A2: "將企劃研究、訊息整理與內容安排形成可重複的方法，讓模板能隨不同品牌及任務調整",
  M2A3: "把企劃思路拆成可銜接的工作模組，將資料、內容產製與檢查組成可重複運作的系統",
  M2A4: "將企劃流程帶進實際執行環境，安排內容工作、監看與交接，讓規劃能持續落實",
  M3A1: "對齊團隊目標、分工與驗收方式，運用 AI 支援個別工作，並由團隊共同檢查交付成果",
  M3A2: "把團隊合作中的有效方法整理成共同範本，讓任務交辦、檢查與交接有一致的依據",
  M3A3: "將跨部門工作拆成清楚的流程與介面，整合資料、權限及例外處理，支持團隊協作",
  M3A4: "管理持續運作的團隊 AI 流程，安排部署、監控、責任與維護，讓系統成為日常協作的一部分",
  M4A1: "從營運目標決定行銷方向與資源取捨，運用 AI 協助彙整資訊，回到可追溯的依據作判斷",
  M4A2: "把策略分析與資源配置的工作方法整理成可反覆使用的範本，持續檢查假設與實際結果",
  M4A3: "將策略、資料與跨部門流程整理成工作系統，清楚定義各環節的輸入、輸出與決策責任",
  M4A4: "從全局安排 AI 工作系統的部署與治理，銜接行銷策略、資源配置及持續維運的責任",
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
