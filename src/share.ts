import type { QuizResult } from "../shared/types";
import { isArchivedScoring, onlineLimitNote } from "../shared/screening";
import { getResultRole } from "./roles";
import { roleAtlasUrl, rolePortraitRegion } from "./role-portrait";

function loadRoleAtlas(): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("角色圖像載入失敗，請再試一次下載圖卡"));
    image.src = roleAtlasUrl;
  });
}

export async function createShareCard(result: QuizResult): Promise<Blob> {
  const role = getResultRole(result);
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("此瀏覽器的圖卡功能待啟用");
  await document.fonts.ready;
  const portrait = role ? await loadRoleAtlas() : null;
  ctx.fillStyle = "#F8FBFA";
  ctx.fillRect(0, 0, 1200, 630);
  ctx.fillStyle = "#E1EFEB";
  ctx.beginPath();
  ctx.ellipse(1110, 130, 400, 390, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#255C57";
  ctx.font = '600 28px "PingFang TC", "Microsoft JhengHei", sans-serif';
  ctx.fillText("2027 行銷人戰力測驗", 64, 76);
  ctx.fillStyle = "#273849";
  ctx.font = `${role ? "500 28px" : "700 48px"} "PingFang TC", "Microsoft JhengHei", sans-serif`;
  ctx.fillText(
    result.development ? "我的雙軸測試定位" : "我的雙軸初步定位",
    64,
    role ? 145 : 165,
  );
  if (role && portrait) {
    ctx.font = '700 58px "PingFang TC", "Microsoft JhengHei", sans-serif';
    ctx.fillText(role.name, 64, 225);
    const region = rolePortraitRegion(role),
      scale = Math.min(360 / region.width, 360 / region.height),
      width = region.width * scale,
      height = region.height * scale;
    ctx.drawImage(
      portrait,
      region.x,
      region.y,
      region.width,
      region.height,
      774 + (360 - width) / 2,
      108 + (360 - height) / 2,
      width,
      height,
    );
  }
  const label = (axis: "M" | "A", x: number, title: string, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, role ? 275 : 220, role ? 310 : 505, role ? 144 : 210);
    ctx.fillStyle = "#273849";
    ctx.font = '500 25px "PingFang TC", "Microsoft JhengHei", sans-serif';
    ctx.fillText(title, x + 30, role ? 319 : 267);
    ctx.font = `${role ? "700 34px" : "700 46px"} "PingFang TC", "Microsoft JhengHei", sans-serif`;
    ctx.fillText(
      result[axis].level
        ? isArchivedScoring(result)
          ? `${result[axis].level} 測試定位`
          : `${result[axis].level} 初步推定`
        : result[axis].label,
      x + 30,
      role ? 382 : 355,
    );
  };
  label("M", 64, "M 行銷專業", "#E1EFEB");
  label("A", role ? 398 : 631, "A AI 工作能力", "#ECE9F5");
  ctx.fillStyle = "#52626A";
  ctx.font = '500 21px "PingFang TC", "Microsoft JhengHei", sans-serif';
  ctx.fillText(
    isArchivedScoring(result)
      ? "開發測試版｜級別與文案供功能驗收，正式內容待確認"
      : `${result.development ? "開發測試版｜" : ""}${onlineLimitNote}`,
    64,
    490,
  );
  ctx.font = '400 19px "PingFang TC", "Microsoft JhengHei", sans-serif';
  ctx.fillText(
    `題庫 ${result.version_id}　評分 ${result.rules_version}`,
    64,
    532,
  );
  ctx.fillStyle = "#255C57";
  ctx.font = '500 22px "PingFang TC", "Microsoft JhengHei", sans-serif';
  ctx.fillText(`${location.origin}/`, 64, 581);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("請再試一次下載圖卡");
  return blob;
}
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
