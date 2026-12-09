import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { App } from "../src/App";
import { HomeRolePreview } from "../src/RolePages";
import manifest from "../design/roles-v1/characters.json";

afterEach(() => vi.unstubAllGlobals());

describe("首頁角色圖鑑預覽", () => {
  it("20 個角色沿用圖鑑名稱、人物及獨立網址", () => {
    const html = renderToStaticMarkup(<HomeRolePreview />);
    expect(html.match(/class="home-role-card"/g)).toHaveLength(20);
    expect(html.match(/role="img"/g)).toHaveLength(20);
    for (const role of manifest.characters) {
      expect(html).toContain(`<h3>${role.name}</h3>`);
      expect(html).toContain(`aria-label="${role.name}角色插畫"`);
      expect(html).toContain(`href="/roles/${role.code}"`);
      expect(html).toContain(`${role.M} × ${role.A}`);
    }
    expect(html).toContain('href="/roles"');
    expect(html).toContain("查看完整角色圖鑑");
    expect(html).not.toMatch(/草案|職能標準及門檻待確認/);
  });

  it("首頁在題庫準備前可閱讀預覽，保留原內容與開始入口", () => {
    vi.stubGlobal("location", { pathname: "/" });
    vi.stubGlobal("sessionStorage", { getItem: () => null });
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('aria-labelledby="home-roles-heading"');
    expect(html).toContain("先認識 20 個行銷角色");
    expect(html).toContain("正在載入測驗");
    expect(html).toContain("現在開放開發測試版體驗");
    expect(html).toContain("兩個面向，分別看見自己");
    expect(html).toContain("讓每一份作答，累積研究的線索");
    expect(html.indexOf('aria-label="測試版本說明"')).toBeLessThan(
      html.indexOf('aria-labelledby="home-roles-heading"'),
    );
    expect(html.indexOf('aria-labelledby="home-roles-heading"')).toBeLessThan(
      html.indexOf('id="about"'),
    );
  });
});
