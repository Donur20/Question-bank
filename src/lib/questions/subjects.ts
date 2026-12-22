export const SUBJECT_ORDER = [
  "기초간호학 개요",
  "기초간호 임상실무",
  "보건간호학 개요",
  "공중보건학 개론",
] as const;

export function compareSubjectName(left: string, right: string) {
  const leftIndex = SUBJECT_ORDER.indexOf(left as (typeof SUBJECT_ORDER)[number]);
  const rightIndex = SUBJECT_ORDER.indexOf(
    right as (typeof SUBJECT_ORDER)[number],
  );
  const leftRank = leftIndex === -1 ? SUBJECT_ORDER.length : leftIndex;
  const rightRank = rightIndex === -1 ? SUBJECT_ORDER.length : rightIndex;

  if (leftRank !== rightRank) {
    return leftRank - rightRank;
  }

  return left.localeCompare(right, "ko");
}
