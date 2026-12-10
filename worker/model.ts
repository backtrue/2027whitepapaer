import type { Axis, PublicQuestion } from "../shared/types";
export type PrivateQuestion = Omit<PublicQuestion, "options"> & {
  options: { option_id: string; text: string; evidence?: boolean }[];
  correct_option_id?: string;
  explanation?: string;
};
export type Condition =
  | { kind: "min_correct"; question_ids: string[]; count: number }
  | { kind: "answer_in"; question_id: string; option_ids: string[] };
export type LevelRule = {
  code: string;
  label: string;
  description: string;
  next: string;
  conditions: Condition[];
};
export type QuizDefinition = {
  version_id: string;
  rules_version: string;
  title: string;
  status: "draft" | "development" | "published";
  approved: boolean;
  development: boolean;
  notice: string;
  created_at: string;
  questions: PrivateQuestion[];
  rules: Record<Axis, { minimum_evidence: number; levels: LevelRule[] }>;
};
export type StoredSubmission = {
  submission_id: string;
  version_id: string;
  completed_at: string;
  payload_hash: string;
  role: string;
  experience: string;
  industry: string;
  result_json: string;
  difficulty_rating?: number | null;
  difficulty_rated_at?: string | null;
};
