export type Axis = "M" | "A";
export type Status = "qualified" | "below_minimum" | "undetermined";
export type QuestionType = "objective" | "self_report" | "background";
export type PublicQuestion = {
  question_id: string;
  axis: Axis | "background";
  type: QuestionType;
  prompt: string;
  options: { option_id: string; text: string }[];
  competency_tag: string;
  level_tag: string;
  display_order: number;
};
export type PublicQuiz = {
  version_id: string;
  rules_version: string;
  title: string;
  development: boolean;
  notice: string;
  questions: PublicQuestion[];
};
export type Answer = { question_id: string; option_id: string };
export type SubmissionInput = {
  submission_id: string;
  version_id: string;
  answers: Answer[];
};
export type AxisResult = {
  stages?: {
    code: string;
    correct: number;
    total: number;
    required: number;
    passed: boolean;
    review: {
      question_id: string;
      display_order: number;
      competency_tag: string;
      prompt: string;
    }[];
  }[];
  advanced?: { correct: number; total: number; self_report_count: number };
  status: Status;
  level: string | null;
  label: string;
  description: string;
  next: string;
  objective: { correct: number; total: number };
  self_report: {
    answered: number;
    total: number;
    responses?: {
      question_id: string;
      level_tag: string;
      prompt: string;
      answer: string;
    }[];
  };
};
export type QuizResult = {
  version_id: string;
  rules_version: string;
  development: boolean;
  M: AxisResult;
  A: AxisResult;
  position: { M: string; A: string } | null;
};
export type Receipt = {
  submission_id: string;
  completed_at: string;
  result: QuizResult;
  review?: ObjectiveReview[];
};
export type ObjectiveReview = {
  question_id: string;
  axis: Axis;
  level_tag: string;
  competency_tag: string;
  display_order: number;
  prompt: string;
  options: { option_id: string; text: string }[];
  selected_option: { option_id: string; text: string };
  correct_option: { option_id: string; text: string };
  is_correct: boolean;
  explanation: string;
};
export type DifficultyRating = { rating: number; rated_at: string };
export type Distribution = Record<string, number>;
export type Cohort = {
  option_id: string;
  label: string;
  count: number;
  M: Distribution;
  A: Distribution;
  matrix: Record<string, number>;
  located: number;
};
export type Statistics = {
  version_id: string;
  rules_version: string;
  development: boolean;
  total: number;
  located: number;
  unpositioned: number;
  M: Distribution;
  A: Distribution;
  matrix: Record<string, number>;
  background: Record<string, Cohort[]>;
  role_by_experience: { role: string; experience: string; count: number }[];
  questions: {
    question_id: string;
    prompt: string;
    type: QuestionType;
    level_tag: string;
    denominator: number;
    correct: number | null;
    correct_rate: number | null;
    options: { option_id: string; text: string; count: number }[];
  }[];
};
