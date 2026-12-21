export const DIFFICULTIES = ["easy", "medium", "hard"] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

export type QuestionOption = {
  number: number;
  text: string;
};

export type SubjectOption = {
  id: string;
  name: string;
};

export type ChapterOption = {
  id: string;
  subject_id: string;
  name: string;
};

export type QuestionListItem = {
  id: string;
  question_text: string;
  question_number: number | null;
  difficulty: Difficulty;
  created_at: string;
  subject_name: string;
  chapter_name: string | null;
  bookmarked: boolean;
};

export type QuestionDetail = {
  id: string;
  subject_id: string;
  chapter_id: string | null;
  question_number: number | null;
  question_text: string;
  options: QuestionOption[];
  correct_answer: number | null;
  explanation: string | null;
  difficulty: Difficulty;
  source_name: string | null;
  source_page: number | null;
  created_at: string;
  updated_at: string;
  subject_name: string;
  chapter_name: string | null;
  bookmarked: boolean;
};

export type QuestionFormState = {
  error?: string;
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: "쉬움",
  medium: "보통",
  hard: "어려움",
};

export const PAGE_SIZE = 10;
