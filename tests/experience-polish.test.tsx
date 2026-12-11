import { afterEach, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  personalResultUrl,
  parseSharedPosition,
  readSharedPosition,
  sharePersonalResult,
} from "../src/result-sharing";
import { SharedResult } from "../src/SharedResult";
import { ResearchPage } from "../src/ResearchPage";
import { Result, DifficultyFeedback } from "../src/App";
import { roles, getResultRole } from "../src/roles";
import { rolePortraitUrl } from "../src/role-portrait";
import { developmentQuizV7 as quiz } from "../fixtures/development-v7";
import { scoreQuiz } from "../worker/engine";
import { submittedReview } from "../worker/review";
import type { Receipt } from "../shared/types";

const base = "https://quiz.thinkwithblack.com";
function selected(m = 4, a = 4) {
  return quiz.questions.map((q) => ({
    question_id: q.question_id,
    option_id:
      q.type === "background"
        ? q.options[0].option_id
        : q.type === "self_report"
          ? "unknown"
          : Number(q.level_tag[1]) <= (q.axis === "M" ? m : a)
            ? q.correct_option_id!
            : q.options.find(
                (o) =>
                  o.option_id !== q.correct_option_id &&
                  o.option_id !== "unknown",
              )!.option_id,
  }));
}
const result = scoreQuiz(quiz, selected());
const receipt: Receipt = {
  submission_id: "17c53d6c-bfb8-4ba4-9eb4-4210b42fc432",
  completed_at: "2026-12-10T00:00:00.000Z",
  result,
  review: submittedReview(quiz, selected()),
};
afterEach(() => vi.unstubAllGlobals());

it.each(roles)("$code 分享連結只傳雙軸，接收頁名稱與級別一致", (role) => {
  const r = scoreQuiz(quiz, selected(role.row, role.column + 1));
  const url = new URL(personalResultUrl(r, base));
  expect(url.pathname).toBe(`/share/${role.code}`);
  expect(url.search).toBe("");
  expect(url.hash).toBe("");
  expect(readSharedPosition(url.pathname, url.hash)).toEqual({
    M: role.M,
    A: role.A,
  });
  expect(url.href).not.toMatch(
    /submission|answers|completed|role=|email|backtrue/,
  );
  vi.stubGlobal("location", { pathname: url.pathname, hash: "" });
  const html = renderToStaticMarkup(<SharedResult />);
  expect(html).toContain(role.name);
  expect(html).toContain(`${role.M} ${role.marketingStages.at(-1)!.label}`);
  expect(html).toContain(`${role.A} ${role.aiStages.at(-1)!.label}`);
  expect(html).toContain("我也來測");
  expect(html).toContain("utm_source=share");
  expect(html).toContain(`utm_content=${role.code}`);
  expect(html).not.toContain('href="/quiz"');
  expect(html).not.toContain("正解");
  expect(html).not.toContain(receipt.submission_id);
  expect(rolePortraitUrl(role)).toMatch(new RegExp(role.code + "\\.webp"));
});
it.each([
  "",
  "#m=M4",
  "#m=M5&a=A4",
  "#m=M4&a=A0",
  "#m=A4&a=M4",
  "#m=M4&m=M2&a=A4",
  "#m=M4&a=A4&submission_id=x",
  "#m=%3Cscript%3E&a=A4",
])("非法分享顯示完整定位提示 %s", (hash) => {
  expect(parseSharedPosition(hash)).toBeNull();
  vi.stubGlobal("location", { hash });
  const html = renderToStaticMarkup(<SharedResult />);
  expect(html).toContain("這個分享連結需要完整的雙軸定位");
  expect(html).not.toContain('class="result-character"');
});
it("矩陣外狀態也能分享，保留狀態而不指定角色", () => {
  const unknown = scoreQuiz(
    quiz,
    selected().map((a, i) =>
      quiz.questions[i].axis === "M" ? { ...a, option_id: "unknown" } : a,
    ),
  );
  const url = new URL(personalResultUrl(unknown, base));
  vi.stubGlobal("location", { hash: url.hash });
  const html = renderToStaticMarkup(<SharedResult />);
  expect(html).toContain("未能判定");
  expect(html).toContain("A4 部署維運級");
  expect(html).not.toContain("全局指揮官");
});
it("原生分享及複製分享都使用個人定位URL", async () => {
  const share = vi.fn().mockResolvedValue(undefined),
    writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share, clipboard: { writeText } });
  await expect(sharePersonalResult(result, base)).resolves.toMatchObject({
    method: "native",
    url: base + "/share/M4A4",
  });
  expect(share).toHaveBeenCalledWith(
    expect.objectContaining({
      title: "我的行銷戰力角色：全局指揮官",
      url: base + "/share/M4A4",
    }),
  );
  expect(writeText).not.toHaveBeenCalled();
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  await sharePersonalResult(result, base);
  expect(writeText).toHaveBeenCalledWith(base + "/share/M4A4");
});
it("取消原生分享保持取消行為，角色與軸值不一致時停止產生連結", async () => {
  const share = vi
      .fn()
      .mockRejectedValue(new DOMException("cancel", "AbortError")),
    writeText = vi.fn();
  vi.stubGlobal("navigator", { share, clipboard: { writeText } });
  await expect(sharePersonalResult(result, base)).rejects.toMatchObject({
    name: "AbortError",
  });
  expect(writeText).not.toHaveBeenCalled();
  const bad = structuredClone(result);
  bad.position!.A = "A2";
  expect(() => personalResultUrl(bad, base)).toThrow();
});
it("結果先顯示角色和解析，難度回饋為末段inline表單且可略過", () => {
  const html = renderToStaticMarkup(
    <Result receipt={receipt} restart={() => {}} />,
  );
  expect(html).not.toMatch(/<dialog|先看結果|略過難度回饋/);
  expect(html.indexOf('class="difficulty-panel"')).toBeGreaterThan(
    html.indexOf('class="share-section"'),
  );
  expect(html).toContain("稍後再填");
  expect(html).toContain("分享我的結果");
  expect(html).toContain("/share/M4A4");
  expect(html).toContain("領取《2027 行銷人才職能白皮書》");
  expect(html).toContain("utm_campaign=result");
  expect(html).toContain("utm_content=M4A4");
  vi.stubGlobal("sessionStorage", {
    getItem: () => JSON.stringify("dismissed"),
  });
  const skipped = renderToStaticMarkup(
    <DifficultyFeedback receipt={receipt} />,
  );
  expect(skipped).toContain("回饋題目難度");
  expect(skipped).not.toContain("<form");
  vi.stubGlobal("sessionStorage", {
    getItem: () =>
      JSON.stringify({ rating: 3, rated_at: receipt.completed_at }),
  });
  const saved = renderToStaticMarkup(<DifficultyFeedback receipt={receipt} />);
  expect(saved).toContain("謝謝你的 3 星評分");
  expect(saved).not.toContain("<form");
});
it("研究說明有獨立內容與同一份匿名告知", () => {
  const html = renderToStaticMarkup(<ResearchPage />);
  expect(html).toContain("關於這份測驗");
  expect(html).toContain("匿名測試資料告知");
  expect(html).toContain("25 題作答");
  expect(html).toContain("測試資料保存至管理者確認結束測試");
});
it("M10/12、A8/8的容錯情境仍為M4/A4；M4/A2名稱獨立對應", () => {
  const r = scoreQuiz(
    quiz,
    selected().map((a) =>
      ["M01", "M04"].includes(a.question_id)
        ? { ...a, option_id: "unknown" }
        : a,
    ),
  );
  expect(r.M.objective).toEqual({ correct: 10, total: 12 });
  expect(r.A.objective).toEqual({ correct: 8, total: 8 });
  expect(r.position).toEqual({ M: "M4", A: "A4" });
  expect(getResultRole(r)!.name).toBe("全局指揮官");
  expect(getResultRole(scoreQuiz(quiz, selected(4, 2)))!.name).toBe(
    "成長佈局者",
  );
});
