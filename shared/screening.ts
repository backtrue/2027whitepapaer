import type { Axis } from "./types";

export const screeningLevels: Record<Axis, string[]> = {
  M: ["M0", "M1", "M2"],
  A: ["A1", "A2"],
};
export const matrixLevels: Record<Axis, string[]> = {
  M: [...screeningLevels.M, "M3", "M4"],
  A: [...screeningLevels.A, "A3", "A4"],
};

// 歷版依當時規則解讀，v7 開放完整角色矩陣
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
export function isFullMatrixQuiz(version: {
  version_id: string;
  rules_version: string;
}) {
  return (
    version.version_id === "dev-2027-v7" &&
    version.rules_version === "dev-rules-v7"
  );
}
export function supportsFullMatrix(version: {
  version_id: string;
  rules_version: string;
}) {
  return isArchivedScoring(version) || isFullMatrixQuiz(version);
}
export function resultScopeNote(version: {
  version_id: string;
  rules_version: string;
}) {
  return isFullMatrixQuiz(version)
    ? "依本次作答探索 M0～M4、A1～A4 的行銷戰力角色"
    : onlineLimitNote;
}
export function usesStageScoring(version: {
  version_id: string;
  rules_version: string;
}) {
  return (
    (version.version_id === "dev-2027-v6" &&
      version.rules_version === "dev-rules-v6") ||
    isFullMatrixQuiz(version)
  );
}
export const onlineLimitNote =
  "本測驗評估到行銷企劃與 AI 工作方法整理，進階能力需搭配實際工作成果評估";
