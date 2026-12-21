import { asDifficulty } from "@/lib/questions/parse";
import type { Difficulty, QuestionOption } from "@/lib/questions/types";

export type ExtractedQuestion = {
  question_number: number | null;
  question_text: string | null;
  options: QuestionOption[];
  correct_answer: number | null;
  explanation: string | null;
  difficulty: Difficulty;
  confidence: number | null;
};

export type ExtractionResult = {
  subject: string | null;
  chapter: string | null;
  questions: ExtractedQuestion[];
};

function asNullableString(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const text = value.trim();
  return text.length > 0 ? text : null;
}

function asNullableNumber(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }

  return value;
}

function parseExtractedOptions(value: unknown): QuestionOption[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item, index) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const option = item as { number?: unknown; text?: unknown };
      const number =
        typeof option.number === "number" && option.number >= 1 && option.number <= 5
          ? option.number
          : index + 1;
      const text = typeof option.text === "string" ? option.text.trim() : "";

      if (!text || number < 1 || number > 5) {
        return null;
      }

      return { number, text };
    })
    .filter((option): option is QuestionOption => option !== null);
}

export function parseExtractionResult(value: unknown): ExtractionResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as {
    subject?: unknown;
    chapter?: unknown;
    questions?: unknown;
  };

  if (!Array.isArray(record.questions)) {
    return null;
  }

  const questions = record.questions
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const question = item as Record<string, unknown>;
      const correct = asNullableNumber(question.correct_answer);
      const confidence = asNullableNumber(question.confidence);

      return {
        question_number: asNullableNumber(question.question_number),
        question_text: asNullableString(question.question_text),
        options: parseExtractedOptions(question.options),
        correct_answer:
          correct !== null && correct >= 1 && correct <= 5 ? correct : null,
        explanation: asNullableString(question.explanation),
        difficulty: asDifficulty(question.difficulty),
        confidence:
          confidence !== null && confidence >= 0 && confidence <= 1
            ? confidence
            : null,
      } satisfies ExtractedQuestion;
    })
    .filter((question): question is ExtractedQuestion => question !== null);

  return {
    subject: asNullableString(record.subject),
    chapter: asNullableString(record.chapter),
    questions,
  };
}

export function readJsonObject(text: string) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const source = fenced?.[1]?.trim() || trimmed;

  try {
    return JSON.parse(source) as unknown;
  } catch {
    return null;
  }
}
