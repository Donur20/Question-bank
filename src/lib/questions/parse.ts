import {
  DIFFICULTIES,
  type Difficulty,
  type QuestionOption,
} from "@/lib/questions/types";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID_PATTERN.test(value);
}

export function isDifficulty(value: string): value is Difficulty {
  return DIFFICULTIES.includes(value as Difficulty);
}

export function asDifficulty(value: unknown): Difficulty {
  return typeof value === "string" && isDifficulty(value) ? value : "medium";
}

export function parseOptions(value: unknown): QuestionOption[] {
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
        typeof option.number === "number" ? option.number : index + 1;
      const text = typeof option.text === "string" ? option.text.trim() : "";

      if (!text) {
        return null;
      }

      return { number, text };
    })
    .filter((item): item is QuestionOption => item !== null)
    .sort((a, b) => a.number - b.number);
}

export function escapeIlike(value: string) {
  return value.replace(/[%_\\]/g, "\\$&");
}

export function readJoinedName(
  value: { name?: string } | { name?: string }[] | null | undefined,
) {
  if (!value) {
    return null;
  }

  if (Array.isArray(value)) {
    return value[0]?.name ?? null;
  }

  return value.name ?? null;
}
