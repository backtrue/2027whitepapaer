import { expect, it } from "vitest";
import { developmentQuizV7 } from "../fixtures/development-v7";
import { publicQuiz } from "../worker/engine";
import { parseQuizDraft, type QuizDraft } from "../src/quiz-draft";
import { createQuestionNavigationGuard } from "../src/quiz-navigation";

const quiz = publicQuiz(developmentQuizV7);
const draft: QuizDraft = {
  version_id: quiz.version_id,
  submission_id: "33bf9f01-4d53-4b7d-a087-7cde876a93cb",
  selected: { M01: "c", M02: "a" },
  index: 2,
};
it("續答保留同一份草稿的答案、所在題目與提交識別碼", () => {
  const restored = parseQuizDraft(JSON.parse(JSON.stringify(draft)), quiz);
  expect(restored).toEqual(draft);
  restored!.selected.M01 = "a";
  expect(draft.selected.M01).toBe("c");
  expect(parseQuizDraft({ ...draft, selected: {}, index: 0 }, quiz)).toEqual({
    ...draft,
    selected: {},
    index: 0,
  });
});
it.each([
  null,
  [],
  {},
  { ...draft, version_id: "dev-2027-v6" },
  { ...draft, submission_id: "broken" },
  { ...draft, selected: null },
  { ...draft, selected: [] },
  { ...draft, selected: { M01: "missing" } },
  { ...draft, selected: { M01: null } },
  { ...draft, selected: { unknown: "a" } },
  ...[-1, 0.5, 25, "2", null].map((index) => ({ ...draft, index })),
])("草稿損壞、過期或含非法答案時有明確驗證結果 %#", (value) => {
  expect(parseQuizDraft(value, quiz)).toBeNull();
});
it("換題的第二下與持續連點都保持保護，停止連點後恢復操作", () => {
  let clock = 100;
  const guard = createQuestionNavigationGuard(() => clock);
  expect(guard.blockActivation()).toBe(false);
  guard.begin();
  for (let i = 0; i < 20; i++) {
    clock += 100;
    expect(guard.blockActivation()).toBe(true);
    expect(guard.isBlocked()).toBe(true);
    expect(guard.remainingMs()).toBe(500);
  }
  clock += 501;
  expect(guard.isBlocked()).toBe(false);
  expect(guard.blockActivation()).toBe(false);
});
it("瀏覽器標記為雙擊／三擊的延遲事件仍受保護，鍵盤單擊在穩定後正常", () => {
  let clock = 100;
  const guard = createQuestionNavigationGuard(() => clock);
  guard.begin();
  clock += 900;
  expect(guard.blockActivation(2)).toBe(true);
  clock += 900;
  expect(guard.blockActivation(3)).toBe(true);
  clock += 501;
  expect(guard.blockActivation(0)).toBe(false);
  expect(guard.remainingMs()).toBe(0);
});
