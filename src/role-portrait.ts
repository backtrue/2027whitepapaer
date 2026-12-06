import atlas from "../design/roles-v1/role-atlas-no-labels-v2.png";
import type { MarketingRole } from "./roles";

export const roleAtlasUrl = atlas;
export const roleAtlasSize = { width: 1122, height: 1402 };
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
