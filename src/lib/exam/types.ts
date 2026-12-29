import type { QuestionOption } from "@/lib/questions/types";

export const EXAM_QUESTION_COUNTS = [10, 20, 30] as const;
export const EXAM_TIME_LIMITS = [20, 40, 60] as const;

export type ExamSetupState = {
  error?: string;
};

export type ExamSubjectChoice = {
  id: string;
  name: string;
  questionCount: number;
};

export type ExamChapterChoice = {
  id: string;
  subjectId: string;
  name: string;
  questionCount: number;
};

export type ExamQuestionView = {
  id: string;
  position: number;
  questionText: string;
  options: QuestionOption[];
};

export type ExamSessionView = {
  id: string;
  subjectName: string;
  totalQuestions: number;
  timeLimitSeconds: number | null;
  startedAt: string;
  endsAt: string | null;
  questions: ExamQuestionView[];
  answers: Record<string, number>;
};

export type ExamResultItem = {
  questionId: string;
  position: number;
  questionText: string;
  options: QuestionOption[];
  selectedAnswer: number | null;
  correctAnswer: number;
  explanation: string | null;
  isCorrect: boolean;
};

export type ExamResultView = {
  id: string;
  subjectName: string;
  chapterName: string;
  totalQuestions: number;
  correctCount: number;
  score: number;
  items: ExamResultItem[];
};

export type ExamActionState = {
  error?: string;
};
