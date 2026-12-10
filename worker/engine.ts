import type {
  Answer,
  Axis,
  AxisResult,
  PublicQuiz,
  QuizResult,
  SubmissionInput,
} from "../shared/types";
import {
  isArchivedScoring,
  matrixLevels,
  screeningLevels,
  isAdvancedTopic,
  usesStageScoring,
  supportsFullMatrix,
  isFullMatrixQuiz,
} from "../shared/screening";
import type { QuizDefinition } from "./model";

export class InputError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const exactKeys = (v: Record<string, unknown>, keys: string[]) =>
  Object.keys(v).length === keys.length &&
  keys.every((k) => Object.hasOwn(v, k));

export function validateDefinition(quiz: QuizDefinition): void {
  const legacy = isArchivedScoring(quiz);
  const stageScoring = usesStageScoring(quiz);
  const full = supportsFullMatrix(quiz);
  const aiEnd = stageScoring ? 22 : 20;
  const total = aiEnd + 3;
  const ids = new Set(quiz.questions.map((q) => q.question_id));
  const ordered = [...quiz.questions].sort(
    (a, b) => a.display_order - b.display_order,
  );
  if (
    quiz.questions.length !== total ||
    ids.size !== total ||
    ordered.some((q, i) => q.display_order !== i + 1) ||
    ordered
      .slice(0, 12)
      .some((q) => q.axis !== "M" || q.type !== "objective") ||
    ordered
      .slice(12, aiEnd)
      .some((q) => q.axis !== "A" || q.type === "background") ||
    ordered
      .slice(aiEnd)
      .some((q) => q.axis !== "background" || q.type !== "background") ||
    !["role", "experience", "industry"].every((id) =>
      ordered.slice(aiEnd).some((q) => q.question_id === id),
    )
  )
    throw new Error(
      `題庫須依序提供 12 道 M 題、${aiEnd - 12} 道 A 題及 3 道背景題`,
    );
  for (const q of quiz.questions) {
    if (
      isFullMatrixQuiz(quiz) &&
      q.type === "objective" &&
      !q.explanation?.trim()
    )
      throw new Error(`題目解析需確認：${q.question_id}`);
    if (
      !legacy &&
      q.axis !== "background" &&
      !matrixLevels[q.axis].includes(q.level_tag)
    )
      throw new Error("題目須指定對應軸的職能主題");
    if (
      !q.prompt ||
      q.options.length < 2 ||
      new Set(q.options.map((o) => o.option_id)).size !== q.options.length ||
      q.options.some((o) => !o.option_id || !o.text)
    )
      throw new Error(`題目選項設定需確認：${q.question_id}`);
    if (
      q.type === "objective"
        ? !q.options.some((o) => o.option_id === q.correct_option_id)
        : q.correct_option_id !== undefined
    )
      throw new Error(`正解設定需確認：${q.question_id}`);
  }
  for (const axis of ["M", "A"] as Axis[]) {
    const rule = quiz.rules[axis];
    if (
      !Number.isInteger(rule.minimum_evidence) ||
      rule.minimum_evidence < 1 ||
      rule.minimum_evidence >
        quiz.questions.filter(
          (q) =>
            q.axis === axis &&
            (full || screeningLevels[axis].includes(q.level_tag)),
        ).length
    )
      throw new Error("判定證據數需確認");
    const codes = (full ? matrixLevels : screeningLevels)[axis];
    if (rule.levels.map((l) => l.code).join() !== codes.join())
      throw new Error("級別順序需確認");
    for (const l of rule.levels) {
      if (!l.label || !l.description || !l.next || !l.conditions.length)
        throw new Error("級別文案與必要條件需確認");
      if (
        stageScoring &&
        (l.conditions.length !== 1 || l.conditions[0].kind !== "min_correct")
      )
        throw new Error("逐階容錯版的每階使用一組客觀題條件");
      for (const c of l.conditions) {
        if (c.kind === "min_correct") {
          if (
            !Number.isInteger(c.count) ||
            c.count < 1 ||
            c.count > c.question_ids.length ||
            new Set(c.question_ids).size !== c.question_ids.length ||
            c.question_ids.some(
              (id) =>
                !quiz.questions.some(
                  (q) =>
                    q.question_id === id &&
                    q.axis === axis &&
                    (legacy || q.level_tag === l.code) &&
                    q.type === "objective",
                ),
            )
          )
            throw new Error("客觀題門檻需確認");
        } else if (c.kind === "answer_in") {
          const q = quiz.questions.find(
            (q) =>
              q.question_id === c.question_id &&
              q.axis === axis &&
              (legacy || q.level_tag === l.code) &&
              q.type === "self_report",
          );
          if (
            !q ||
            !c.option_ids.length ||
            c.option_ids.some(
              (id) => !q.options.some((o) => o.option_id === id),
            )
          )
            throw new Error("自評條件需確認");
        } else throw new Error("評分條件類型需確認");
      }
    }
  }
}

export function publicQuiz(quiz: QuizDefinition): PublicQuiz {
  return {
    version_id: quiz.version_id,
    rules_version: quiz.rules_version,
    title: quiz.title,
    development: quiz.development,
    notice: quiz.notice,
    questions: [...quiz.questions]
      .sort((a, b) => a.display_order - b.display_order)
      .map((q) => ({
        question_id: q.question_id,
        axis: q.axis,
        type: q.type,
        prompt: q.prompt,
        competency_tag: q.competency_tag,
        level_tag: q.level_tag,
        display_order: q.display_order,
        options: q.options.map((o) => ({
          option_id: o.option_id,
          text: o.text,
        })),
      })),
  };
}

export function validateInput(
  value: unknown,
  quiz: QuizDefinition,
): SubmissionInput {
  if (
    !object(value) ||
    !exactKeys(value, ["submission_id", "version_id", "answers"]) ||
    typeof value.submission_id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value.submission_id,
    ) ||
    value.version_id !== quiz.version_id ||
    !Array.isArray(value.answers)
  )
    throw new InputError("請使用目前題庫與有效的匿名提交識別碼");
  const answers: Answer[] = [];
  const seen = new Set<string>();
  for (const a of value.answers) {
    if (
      !object(a) ||
      !exactKeys(a, ["question_id", "option_id"]) ||
      typeof a.question_id !== "string" ||
      typeof a.option_id !== "string"
    )
      throw new InputError("請確認答案格式");
    const q = quiz.questions.find((q) => q.question_id === a.question_id);
    if (
      !q ||
      seen.has(q.question_id) ||
      !q.options.some((o) => o.option_id === a.option_id)
    )
      throw new InputError("請確認題目與選項，每題提供一個答案");
    seen.add(q.question_id);
    answers.push({ question_id: a.question_id, option_id: a.option_id });
  }
  if (answers.length !== quiz.questions.length)
    throw new InputError(`請完成全部 ${quiz.questions.length} 題後提交`);
  return {
    submission_id: value.submission_id,
    version_id: quiz.version_id,
    answers: answers.sort((a, b) => a.question_id.localeCompare(b.question_id)),
  };
}

export function scoreQuiz(quiz: QuizDefinition, answers: Answer[]): QuizResult {
  const stageScoring = usesStageScoring(quiz);
  const full = supportsFullMatrix(quiz);
  const selected = new Map(answers.map((a) => [a.question_id, a.option_id]));
  const axisScore = (axis: Axis): AxisResult => {
    const qs = quiz.questions.filter((q) => q.axis === axis);
    const objective = qs.filter(
      (q) =>
        q.type === "objective" &&
        (!stageScoring || full || screeningLevels[axis].includes(q.level_tag)),
    );
    const self = qs.filter((q) => q.type === "self_report");
    const eligible = isArchivedScoring(quiz)
      ? qs
      : qs.filter(
          (q) =>
            (full || screeningLevels[axis].includes(q.level_tag)) &&
            (!stageScoring || q.type === "objective"),
        );
    const evidence = eligible.filter((q) =>
      q.options.some(
        (o) =>
          o.option_id === selected.get(q.question_id) && o.evidence !== false,
      ),
    ).length;
    const advanced = qs.filter((q) => isAdvancedTopic(q.level_tag));
    const highObjective = advanced.filter((q) => q.type === "objective");
    const summary = {
      ...(!isArchivedScoring(quiz) && {
        advanced: {
          correct: highObjective.filter(
            (q) => selected.get(q.question_id) === q.correct_option_id,
          ).length,
          total: highObjective.length,
          self_report_count: advanced.filter((q) => q.type === "self_report")
            .length,
        },
      }),
      objective: {
        correct: objective.filter(
          (q) => selected.get(q.question_id) === q.correct_option_id,
        ).length,
        total: objective.length,
      },
      self_report: {
        ...(stageScoring && {
          responses: self.map((q) => ({
            question_id: q.question_id,
            level_tag: q.level_tag,
            prompt: q.prompt,
            answer: q.options.find(
              (o) => o.option_id === selected.get(q.question_id),
            )!.text,
          })),
        }),
        answered: self.filter((q) =>
          q.options.some(
            (o) =>
              o.option_id === selected.get(q.question_id) &&
              o.evidence !== false,
          ),
        ).length,
        total: self.length,
      },
      ...(stageScoring && {
        stages: quiz.rules[axis].levels.map((level) => {
          const condition = level.conditions[0];
          if (condition.kind !== "min_correct")
            throw new Error("逐階客觀題條件待確認");
          const items = objective.filter((q) =>
            condition.question_ids.includes(q.question_id),
          );
          const correct = items.filter(
            (q) => selected.get(q.question_id) === q.correct_option_id,
          ).length;
          return {
            code: level.code,
            correct,
            total: items.length,
            required: condition.count,
            passed: correct >= condition.count,
            review: items
              .filter(
                (q) => selected.get(q.question_id) !== q.correct_option_id,
              )
              .map((q) => ({
                question_id: q.question_id,
                display_order: q.display_order,
                competency_tag: q.competency_tag,
                prompt: q.prompt,
              })),
          };
        }),
      }),
    };
    if (evidence < quiz.rules[axis].minimum_evidence)
      return {
        ...summary,
        status: "undetermined",
        level: null,
        label: "未能判定",
        description: "本次可用作答證據尚待補充",
        next: "可依實際情況重新作答，補充情境判斷或工作經驗",
      };
    let achieved = null;
    for (const level of quiz.rules[axis].levels) {
      const passed = level.conditions.every((c) =>
        c.kind === "min_correct"
          ? c.question_ids.filter(
              (id) =>
                selected.get(id) ===
                quiz.questions.find((q) => q.question_id === id)
                  ?.correct_option_id,
            ).length >= c.count
          : c.option_ids.includes(selected.get(c.question_id) ?? ""),
      );
      if (!passed) break;
      achieved = level;
    }
    if (!achieved)
      return {
        ...summary,
        status: "below_minimum",
        level: null,
        label: "未達測試起點",
        description: "本次作答尚待符合測試版本的起點條件",
        next: "可先回顧起點階段的情境判斷與工作經驗",
      };
    return {
      ...summary,
      status: "qualified",
      level: achieved.code,
      label: achieved.label,
      description: achieved.description,
      next: achieved.next,
    };
  };
  const M = axisScore("M"),
    A = axisScore("A");
  return {
    version_id: quiz.version_id,
    rules_version: quiz.rules_version,
    development: quiz.development,
    M,
    A,
    position: M.level && A.level ? { M: M.level, A: A.level } : null,
  };
}
