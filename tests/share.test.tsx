import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createShareCard } from "../src/share";
import { ResultRoleSummary } from "../src/RolePages";
import { levelTitle, roles } from "../src/roles";
import { roleAtlasUrl, rolePortraitRegion } from "../src/role-portrait";
import { scoreQuiz } from "../worker/engine";
import { developmentQuiz } from "../fixtures/development";
import { answersAt } from "./helpers";

let autoLoad: boolean;
let images: TestImage[];
class TestImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  url = "";
  set src(value: string) {
    this.url = value;
    images.push(this);
    if (autoLoad) queueMicrotask(() => this.onload?.());
  }
}
const ctx = {
  fillStyle: "",
  font: "",
  fillRect: vi.fn(),
  beginPath: vi.fn(),
  ellipse: vi.fn(),
  fill: vi.fn(),
  fillText: vi.fn(),
  drawImage: vi.fn(),
};
const canvas = {
  width: 0,
  height: 0,
  getContext: vi.fn(() => ctx),
  toBlob: vi.fn((callback: BlobCallback, _type: string) =>
    callback(new Blob(["canvas output"], { type: "image/png" })),
  ),
};
const texts = () => ctx.fillText.mock.calls.map((args) => String(args[0]));

beforeEach(() => {
  vi.clearAllMocks();
  autoLoad = true;
  images = [];
  canvas.toBlob.mockImplementation((callback) =>
    callback(new Blob(["canvas output"], { type: "image/png" })),
  );
  vi.stubGlobal("document", {
    createElement: vi.fn(() => canvas),
    fonts: { ready: Promise.resolve() },
  });
  vi.stubGlobal("location", { origin: "http://127.0.0.1:4173" });
  vi.stubGlobal("Image", TestImage);
});
afterEach(() => vi.unstubAllGlobals());

describe("結果頁與分享圖卡的角色一致性", () => {
  it.each(roles)("$code 的名稱與人物對應實際雙軸結果", async (role) => {
    const result = scoreQuiz(
      developmentQuiz,
      answersAt(role.row, role.column + 1),
    );
    expect(result.position).toEqual({ M: role.M, A: role.A });
    const html = renderToStaticMarkup(<ResultRoleSummary result={result} />);
    expect(html).toContain(`<h2 id="result-character-name">${role.name}</h2>`);
    expect(html).toContain(`aria-label="${role.name}角色插畫"`);
    expect(html).toContain(`href="/roles/${role.code}"`);
    expect(html).toContain(`${role.M} × ${role.A}`);

    const blob = await createShareCard(result);
    expect(blob.type).toBe("image/png");
    expect([canvas.width, canvas.height]).toEqual([1200, 630]);
    expect(canvas.toBlob).toHaveBeenCalledWith(
      expect.any(Function),
      "image/png",
    );
    expect(texts()).toContain(role.name);
    expect(texts()).toContain("行銷專業");
    expect(texts()).toContain("AI 工作能力");
    expect(texts()).not.toContain("A AI 工作能力");
    expect(texts()).not.toContain("M 行銷專業");
    expect(texts()).toContain(
      `${role.M} ${role.marketingStages.at(-1)!.label}`,
    );
    expect(texts()).toContain(`${role.A} ${role.aiStages.at(-1)!.label}`);
    expect(texts().join(" ")).not.toMatch(/初步|推定|判定/);
    expect(images[0].url).toBe(roleAtlasUrl);

    const region = rolePortraitRegion(role);
    expect(ctx.drawImage).toHaveBeenCalledTimes(1);
    const [image, sx, sy, sw, sh, dx, dy, dw, dh] = ctx.drawImage.mock.calls[0];
    expect(image).toBe(images[0]);
    expect([sx, sy, sw, sh]).toEqual([
      region.x,
      region.y,
      region.width,
      region.height,
    ]);
    expect(dw / dh).toBeCloseTo(region.width / region.height);
    expect(dx).toBeGreaterThanOrEqual(774);
    expect(dy).toBeGreaterThanOrEqual(108);
    expect(dx + dw).toBeLessThanOrEqual(1134);
    expect(dy + dh).toBeLessThanOrEqual(468);
    expect(ctx.drawImage.mock.invocationCallOrder[0]).toBeLessThan(
      canvas.toBlob.mock.invocationCallOrder[0],
    );
    expect(texts()).toContain(
      "開發測試版｜級別與文案供功能驗收，正式內容待確認",
    );
    expect(texts()).toContain(
      `題庫 ${result.version_id}　評分 ${result.rules_version}`,
    );
    expect(texts()).toContain("http://127.0.0.1:4173/");
  });

  const valid = scoreQuiz(developmentQuiz, answersAt());
  const unknown = scoreQuiz(
    developmentQuiz,
    answersAt().map((answer) =>
      ["role", "experience", "industry"].includes(answer.question_id)
        ? answer
        : { ...answer, option_id: "unknown" },
    ),
  );
  it.each([
    { name: "雙軸未達", result: scoreQuiz(developmentQuiz, answersAt(-1, 0)) },
    { name: "AI 軸未達", result: scoreQuiz(developmentQuiz, answersAt(4, 0)) },
    { name: "未能判定", result: unknown },
    { name: "缺少位置", result: { ...valid, position: null } },
    {
      name: "位置與級別不一致",
      result: { ...valid, position: { M: "M2", A: "A3" } },
    },
  ])("$name 沿用雙軸狀態呈現", async ({ result }) => {
    expect(renderToStaticMarkup(<ResultRoleSummary result={result} />)).toBe(
      "",
    );
    await createShareCard(result);
    expect(images).toHaveLength(0);
    expect(ctx.drawImage).not.toHaveBeenCalled();
    for (const role of roles) expect(texts()).not.toContain(role.name);
    for (const axis of ["M", "A"] as const)
      expect(texts()).toContain(
        result[axis].level
          ? levelTitle(result[axis].level)
          : result[axis].label,
      );
  });

  it("圖像載入完成後才輸出完整圖卡", async () => {
    autoLoad = false;
    const card = createShareCard(valid);
    await Promise.resolve();
    expect(images).toHaveLength(1);
    expect(canvas.toBlob).not.toHaveBeenCalled();
    images[0].onload?.();
    await card;
    expect(ctx.drawImage).toHaveBeenCalledOnce();
    expect(canvas.toBlob).toHaveBeenCalledOnce();
  });

  it("圖像載入失敗時提供重試訊息", async () => {
    autoLoad = false;
    const card = createShareCard(valid);
    await Promise.resolve();
    images[0].onerror?.();
    await expect(card).rejects.toThrow("角色圖像載入失敗，請再試一次下載圖卡");
    expect(canvas.toBlob).not.toHaveBeenCalled();
  });

  it("圖卡輸出失敗時保留重試訊息", async () => {
    canvas.toBlob.mockImplementation((callback) => callback(null));
    await expect(createShareCard(valid)).rejects.toThrow("請再試一次下載圖卡");
  });
});

it("v5 全答對圖卡顯示 M2、A2 的角色圖像與線上範圍", async () => {
  const { developmentQuizV5: quiz } =
    await import("../fixtures/development-v5");
  const result = scoreQuiz(
    quiz,
    quiz.questions.map((q) => ({
      question_id: q.question_id,
      option_id: q.correct_option_id ?? q.options[0].option_id,
    })),
  );
  await createShareCard(result);
  expect(texts()).toContain("企劃整合師");
  expect(texts()).toContain("M2 整合企劃級");
  expect(texts()).toContain("A2 方法設計級");
  expect(texts().join(" ")).toContain("本測驗評估到行銷企劃與 AI 工作方法整理");
  expect(ctx.drawImage.mock.calls[0].slice(1, 5)).toEqual(
    (() => {
      const { x, y, width, height } = rolePortraitRegion(
        roles.find((r) => r.code === "M2A2")!,
      );
      return [x, y, width, height];
    })(),
  );
});

it("v7 全答對圖卡呈現M4/A4角色，使用完整矩陣的測驗定位文案", async () => {
  const { developmentQuizV7: quiz } =
    await import("../fixtures/development-v7");
  const result = scoreQuiz(
    quiz,
    quiz.questions.map((q) => ({
      question_id: q.question_id,
      option_id:
        q.correct_option_id ??
        (q.type === "self_report" ? "unknown" : q.options[0].option_id),
    })),
  );
  await createShareCard(result);
  expect(result.position).toEqual({ M: "M4", A: "A4" });
  expect(texts()).toContain(roles.find((r) => r.code === "M4A4")!.name);
  expect(texts()).toContain("M4 策略決策級");
  expect(texts()).toContain("A4 部署維運級");
  expect(texts().join(" ")).toContain("依本次作答探索 M0～M4、A1～A4");
  expect(texts().join(" ")).not.toContain("本測驗評估到行銷企劃");
});
