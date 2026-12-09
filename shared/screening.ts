import type { Axis } from "./types";

export const screeningLevels: Record<Axis, string[]> = {
  M: ["M0", "M1", "M2"],
  A: ["A1", "A2"],
};
export const matrixLevels: Record<Axis, string[]> = {
  M: [...screeningLevels.M, "M3", "M4"],
  A: [...screeningLevels.A, "A3", "A4"],
};

// 舊開發紀錄依原版本還原，後續題本一律使用白皮書的線上上限
const archivedRules: Record<string, string> = {
  "dev-2027-v1": "dev-rules-v1",
  "dev-2027-v2": "dev-rules-v2",
  "dev-2027-v3": "dev-rules-v3",
  "dev-2027-v4": "dev-rules-v3",
};
export function isArchivedScoring(version: {
  version_id: string;
  rules_version: string;
}) {
  return archivedRules[version.version_id] === version.rules_version;
}
export function isAdvancedTopic(level: string) {
  return ["M3", "M4", "A3", "A4"].includes(level);
}
export function usesStageScoring(version: {
  version_id: string;
  rules_version: string;
}) {
  return (
    version.version_id === "dev-2027-v6" &&
    version.rules_version === "dev-rules-v6"
  );
}
export const onlineLimitNote =
  "本測驗評估到行銷企劃與 AI 工作方法整理，進階能力需搭配實際工作成果評估";
