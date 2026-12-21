import { getStorageBucket } from "@/lib/supabase/env";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const SIGNED_URL_SECONDS = 300;

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

export const EXTRACTION_STATUS_LABELS = {
  uploaded: "업로드 완료",
  analyzing: "분석 중",
  review: "검수 대기",
  registered: "등록 완료",
  failed: "실패",
} as const;

export type ExtractionStatus = keyof typeof EXTRACTION_STATUS_LABELS;

export function getQuestionImageBucket() {
  return getStorageBucket();
}

export function detectImageType(bytes: Uint8Array): AllowedImageType | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function extensionFor(mimeType: AllowedImageType) {
  if (mimeType === "image/jpeg") {
    return "jpg";
  }

  if (mimeType === "image/png") {
    return "png";
  }

  return "webp";
}

export function sanitizeFilename(name: string) {
  const cleaned = name.replace(/[^\w.\-가-힣 ()[\]]+/g, "").trim();
  return cleaned.slice(0, 120) || "image";
}

export function isOwnedImagePath(path: string, userId: string) {
  if (!path || path.includes("..") || path.includes("\\") || path.startsWith("/")) {
    return false;
  }

  const [folder, file, extra] = path.split("/");
  return folder === userId && Boolean(file) && extra === undefined;
}

export function isExtractionStatus(value: string): value is ExtractionStatus {
  return value in EXTRACTION_STATUS_LABELS;
}

export function formatFileSize(bytes: number | null) {
  if (!bytes || bytes < 1) {
    return "크기 정보 없음";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
