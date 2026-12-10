import atlas from "../design/roles-v1/role-atlas-no-labels-v2.webp";
import type { MarketingRole } from "./roles";

export const roleAtlasUrl = atlas;
export const roleAtlasSize = { width: 1122, height: 1402 };
const portraits = import.meta.glob<string>(
  "../design/roles-v1/portraits/*.webp",
  { eager: true, query: "?url", import: "default" },
);
export function rolePortraitUrl(role: MarketingRole) {
  const url = portraits[`../design/roles-v1/portraits/${role.code}.webp`];
  if (!url) throw new Error("角色插畫資產需確認");
  return url;
}
export function rolePortraitRegion(role: MarketingRole) {
  const columns = [
    { x: 8, width: 273 },
    { x: 291, width: 263 },
    { x: 564, width: 268 },
    { x: 842, width: 272 },
  ];
  const rows = [
    { y: 8, height: 269 },
    { y: 286, height: 278 },
    { y: 573, height: 252 },
    { y: 835, height: 253 },
    { y: 1099, height: 294 },
  ];
  return { ...columns[role.column], ...rows[role.row] };
}
