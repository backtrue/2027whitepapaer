import type { QuizResult } from "../shared/types";
import { matrixLevels } from "../shared/screening";
import { roleSharePath } from "../shared/links";
import { getRole, levelTitle } from "./roles";

export type SharedPosition = { M: string; A: string };
const states = ["below_minimum", "undetermined"];
const valid = (axis: "M" | "A", value: string) =>
  matrixLevels[axis].includes(value) || states.includes(value);
export function parseSharedPosition(hash: string): SharedPosition | null {
  if (!hash || hash.length > 160) return null;
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  if (
    [...params.keys()].some((k) => k !== "m" && k !== "a") ||
    params.getAll("m").length !== 1 ||
    params.getAll("a").length !== 1
  )
    return null;
  const M = params.get("m")!,
    A = params.get("a")!;
  return valid("M", M) && valid("A", A) ? { M, A } : null;
}

/**
 * 路徑式分享優先，例如 /share/M3A1。
 * 舊連結仍可從 #m= 與 #a= 讀取，而且只接受雙軸代碼。
 */
export function readSharedPosition(
  pathname = "",
  hash = "",
): SharedPosition | null {
  const match = pathname.match(/^\/share\/(M[0-4]A[1-4])\/?$/);
  if (match) return { M: match[1].slice(0, 2), A: match[1].slice(2) };
  return parseSharedPosition(hash);
}

/** 讀取目前網址上的分享定位。沒有瀏覽器位置時回傳 null。 */
export function currentSharedPosition(): SharedPosition | null {
  if (typeof location === "undefined") return null;
  return readSharedPosition(location.pathname ?? "", location.hash ?? "");
}
export function sharedAxisLabel(value: string) {
  return value === "below_minimum"
    ? "未達測試起點"
    : value === "undetermined"
      ? "未能判定"
      : levelTitle(value);
}
export function personalResultPath(result: QuizResult): string {
  const value = (axis: "M" | "A") => {
    const r = result[axis];
    if (
      r.status === "qualified" &&
      r.level &&
      matrixLevels[axis].includes(r.level)
    )
      return r.level;
    if (states.includes(r.status) && r.level === null) return r.status;
    throw new Error("請重新開啟本次測驗結果後分享");
  };
  const M = value("M"),
    A = value("A");
  const located = matrixLevels.M.includes(M) && matrixLevels.A.includes(A);
  if (
    located
      ? result.position?.M !== M || result.position?.A !== A
      : result.position !== null
  )
    throw new Error("請重新開啟本次測驗結果後分享");
  if (located) return roleSharePath(`${M}${A}`);
  return "/share#" + new URLSearchParams({ m: M, a: A }).toString();
}
export function personalResultUrl(result: QuizResult, origin: string): string {
  return new URL(personalResultPath(result), origin).href;
}
export async function sharePersonalResult(result: QuizResult, origin: string) {
  const url = personalResultUrl(result, origin);
  const parsed = new URL(url);
  const position = readSharedPosition(parsed.pathname, parsed.hash);
  if (!position) throw new Error("請重新開啟本次測驗結果後分享");
  const role = getRole(position.M + position.A);
  if (navigator.share) {
    await navigator.share({
      title: role ? `我的行銷戰力角色：${role.name}` : "我的行銷戰力探索",
      text: `我的測驗定位：${sharedAxisLabel(position.M)} × ${sharedAxisLabel(position.A)}`,
      url,
    });
    return { method: "native" as const, url };
  }
  await navigator.clipboard.writeText(url);
  return { method: "clipboard" as const, url };
}
