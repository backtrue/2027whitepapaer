import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import manifest from "../design/roles-v1/characters.json";
import {
  RoleDetail,
  RoleIndex,
  RoleMissing,
  RolePortrait,
  ResultRoleLink,
} from "../src/RolePages";
import { rolePortraitRegion, roleAtlasSize } from "../src/role-portrait";
import {
  getRole,
  getResultRole,
  resolveRoleRoute,
  rolePath,
  roles,
} from "../src/roles";
import { scoreQuiz } from "../worker/engine";
import { developmentQuiz } from "../fixtures/development";
import { answersAt, setAnswer } from "./helpers";

describe("20 個獨立角色頁", () => {
  it("完整沿用角色圖鑑的 20 個名稱、代碼及圖像位置", () => {
    expect(roles).toHaveLength(20);
    expect(new Set(roles.map(rolePath)).size).toBe(20);
    expect(new Set(roles.map((role) => role.summary)).size).toBe(20);
    for (const original of manifest.characters) {
      const role = getRole(original.code)!;
      expect(role.name).toBe(original.name);
      expect(role.family).toBe(original.family);
      expect(role.accent).toBe(original.accent);
      expect(role.M).toBe(original.M);
      expect(role.A).toBe(original.A);
      expect(role.row).toBe(Number(original.M.slice(1)));
      expect(role.column).toBe(Number(original.A.slice(1)) - 1);
    }
  });
  it.each(manifest.characters)(
    "$code 直接網址對應正確名稱及雙軸技能",
    (character) => {
      const route = resolveRoleRoute(`/roles/${character.code}`);
      expect(route?.kind).toBe("detail");
      if (!route || route.kind !== "detail")
        throw new Error("角色網址解析失敗");
      const html = renderToStaticMarkup(<RoleDetail role={route.role} />);
      expect(html).toContain(`<h1>${character.name}</h1>`);
      expect(html).toContain("這個角色所需的技能");
      expect(html).toContain('id="skill-M"');
      expect(html).toContain('id="skill-A"');
      expect(html).toContain(route.role.summary);
      expect(html).not.toMatch(/草案|開發預覽|待作者確認|門檻待確認/);
      for (const stage of [
        ...route.role.marketingStages,
        ...route.role.aiStages,
      ]) {
        expect(stage.label).toMatch(/級$/);
        expect(html).toContain(`${stage.code}｜${stage.label}`);
        for (const skill of stage.skills) {
          expect(html).toContain(skill.title);
          expect(html).toContain(skill.detail);
        }
      }
      expect(html).toContain('href="/roles"');
      expect(html).toContain('href="/"');
    },
  );
  it("圖鑑提供完整 20 個獨立網址", () => {
    const html = renderToStaticMarkup(<RoleIndex />);
    expect(html).not.toMatch(/草案|開發預覽|門檻待確認/);
    for (const role of roles)
      expect(html).toContain(`href="${rolePath(role)}"`);
    expect(html.match(/class="role-card"/g)).toHaveLength(20);
  });
  it("M0A4 同時保留基礎行銷及累積 AI 技能", () => {
    const role = getRole("M0A4")!;
    expect(role.marketingStages.map((stage) => stage.code)).toEqual(["M0"]);
    expect(role.aiStages.map((stage) => stage.code)).toEqual([
      "A1",
      "A2",
      "A3",
      "A4",
    ]);
    const html = renderToStaticMarkup(<RoleDetail role={role} />);
    expect(html).toContain("把 AI 任務交代清楚");
    expect(html).toContain("讓流程依排程執行");
    expect(html).not.toContain("決定行銷優先順序");
  });
  it("M4A1 的行銷與 AI 階段分開累積", () => {
    const role = getRole("M4A1")!;
    expect(role.marketingStages.map((stage) => stage.code)).toEqual([
      "M0",
      "M1",
      "M2",
      "M3",
      "M4",
    ]);
    expect(role.aiStages.map((stage) => stage.code)).toEqual(["A1"]);
    const html = renderToStaticMarkup(<RoleDetail role={role} />);
    expect(html).toContain("問清楚要交什麼");
    expect(html).toContain("分配短期與長期資源");
    expect(html).not.toContain("讓流程依排程執行");
  });
  it("角色圖像的首格、中間格及末格各自對應既有圖集", () => {
    for (const [code, expectedRegion] of [
      ["M0A1", { x: 8, width: 273, y: 8, height: 269 }],
      ["M2A3", { x: 564, width: 268, y: 573, height: 252 }],
      ["M4A4", { x: 842, width: 272, y: 1099, height: 294 }],
    ] as const) {
      const html = renderToStaticMarkup(<RolePortrait role={getRole(code)!} />);
      expect(rolePortraitRegion(getRole(code)!)).toEqual(expectedRegion);
      expect(html).toContain('role="img"');
      expect(html).toContain(getRole(code)!.name);
    }
  });
  it("圖集尺寸及每個人物的獨立範圍維持一致", () => {
    const image = readFileSync("design/roles-v1/role-atlas-no-labels-v2.png");
    expect({
      width: image.readUInt32BE(16),
      height: image.readUInt32BE(20),
    }).toEqual(roleAtlasSize);
    for (const role of roles) {
      const region = rolePortraitRegion(role);
      expect(region.x).toBeGreaterThanOrEqual(0);
      expect(region.y).toBeGreaterThanOrEqual(0);
      expect(region.x + region.width).toBeLessThanOrEqual(roleAtlasSize.width);
      expect(region.y + region.height).toBeLessThanOrEqual(
        roleAtlasSize.height,
      );
      const next = roles.find(
        (candidate) =>
          candidate.M === `M${role.row + 1}` && candidate.A === role.A,
      );
      if (next)
        expect(region.y + region.height).toBeLessThan(
          rolePortraitRegion(next).y,
        );
    }
  });
  it.each([
    "/roles/M5A1",
    "/roles/M2A0",
    "/roles/unknown",
    "/roles/M2A3/other",
    "/roles/%3Cscript%3E",
  ])("無效網址 %s 提供圖鑑指引", (path) => {
    expect(resolveRoleRoute(path)).toEqual({ kind: "missing" });
    const html = renderToStaticMarkup(<RoleMissing />);
    expect(html).toContain("請從角色圖鑑選擇一個角色");
    expect(html).toContain('href="/roles"');
  });
  it("圖鑑及角色網址支援尾斜線，原有頁面由原路由處理", () => {
    expect(resolveRoleRoute("/roles")).toEqual({ kind: "index" });
    expect(resolveRoleRoute("/roles/")).toEqual({ kind: "index" });
    expect(resolveRoleRoute("/roles/M2A3/")?.kind).toBe("detail");
    for (const path of ["/", "/quiz", "/result", "/admin"])
      expect(resolveRoleRoute(path)).toBeNull();
  });
});

describe("結果與角色頁的連結", () => {
  it("有效雙軸結果連到正確角色名稱及網址", () => {
    const result = scoreQuiz(developmentQuiz, answersAt(2, 3));
    expect(getResultRole(result)?.code).toBe("M2A3");
    const html = renderToStaticMarkup(<ResultRoleLink result={result} />);
    expect(html).toContain('href="/roles/M2A3"');
    expect(html).toContain("創意建築師");
  });
  it("未達及未判定結果維持矩陣外狀態", () => {
    const below = scoreQuiz(
      developmentQuiz,
      setAnswer(answersAt(), "M01", "b"),
    );
    const unknownAnswers = answersAt().map((answer) =>
      ["role", "experience", "industry"].includes(answer.question_id)
        ? answer
        : { ...answer, option_id: "unknown" },
    );
    const unknown = scoreQuiz(developmentQuiz, unknownAnswers);
    for (const result of [below, unknown]) {
      expect(getResultRole(result)).toBeUndefined();
      expect(renderToStaticMarkup(<ResultRoleLink result={result} />)).toBe("");
    }
  });
  it("角色對應須同時符合雙軸狀態、級別與矩陣位置", () => {
    const valid = scoreQuiz(developmentQuiz, answersAt());
    for (const result of [
      { ...valid, position: null },
      { ...valid, M: { ...valid.M, status: "below_minimum" as const } },
      { ...valid, position: { M: "M2", A: "A3" } },
      {
        ...valid,
        M: { ...valid.M, level: "M9" },
        position: { M: "M9", A: "A4" },
      },
    ])
      expect(getResultRole(result)).toBeUndefined();
  });
});
