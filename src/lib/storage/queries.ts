import type { SupabaseClient } from "@supabase/supabase-js";
import { getAuthClaims } from "@/lib/supabase/auth";
import { isAdminClaim } from "@/lib/auth/roles";
import {
  parseExtractionResult,
  type ExtractionResult,
} from "@/lib/ai/extraction";
import {
  EXTRACTION_STATUS_LABELS,
  SIGNED_URL_SECONDS,
  getQuestionImageBucket,
  isExtractionStatus,
  isOwnedImagePath,
} from "@/lib/storage/images";
import { isUuid } from "@/lib/questions/parse";

export type UploadBatch = {
  id: string;
  imagePath: string;
  originalFilename: string;
  mimeType: string | null;
  fileSizeBytes: number | null;
  status: keyof typeof EXTRACTION_STATUS_LABELS;
  createdAt: string;
  previewUrl: string | null;
  errorMessage: string | null;
  extraction: ExtractionResult | null;
};

export async function requireAdmin() {
  const { supabase, claims } = await getAuthClaims();
  const userId = claims?.sub;

  if (!userId || !isAdminClaim(claims)) {
    return null;
  }

  return { supabase, userId };
}

function mapBatch(row: {
  id: string;
  image_path: string;
  original_filename: string | null;
  mime_type: string | null;
  file_size_bytes: number | null;
  status: string;
  created_at: string;
  raw_result: unknown;
  error_message: string | null;
}): Omit<UploadBatch, "previewUrl"> {
  return {
    id: row.id,
    imagePath: row.image_path,
    originalFilename: row.original_filename || "이름 없는 이미지",
    mimeType: row.mime_type,
    fileSizeBytes: row.file_size_bytes,
    status: isExtractionStatus(row.status) ? row.status : "uploaded",
    createdAt: row.created_at,
    errorMessage: row.error_message,
    extraction: parseExtractionResult(row.raw_result),
  };
}

async function withPreview(
  supabase: SupabaseClient,
  userId: string,
  batch: Omit<UploadBatch, "previewUrl">,
): Promise<UploadBatch> {
  if (!isOwnedImagePath(batch.imagePath, userId)) {
    return { ...batch, previewUrl: null };
  }

  const { data } = await supabase.storage
    .from(getQuestionImageBucket())
    .createSignedUrl(batch.imagePath, SIGNED_URL_SECONDS);

  return { ...batch, previewUrl: data?.signedUrl ?? null };
}

export async function getUploadBatches() {
  const auth = await requireAdmin();

  if (!auth) {
    return [];
  }

  const { data, error } = await auth.supabase
    .from("extraction_batches")
    .select(
      "id, image_path, original_filename, mime_type, file_size_bytes, status, created_at, raw_result, error_message",
    )
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error || !data) {
    return [];
  }

  return Promise.all(
    data.map((row) => withPreview(auth.supabase, auth.userId, mapBatch(row))),
  );
}

export async function getUploadBatch(batchId: string) {
  const auth = await requireAdmin();

  if (!auth || !isUuid(batchId)) {
    return null;
  }

  const { data, error } = await auth.supabase
    .from("extraction_batches")
    .select(
      "id, image_path, original_filename, mime_type, file_size_bytes, status, created_at, raw_result, error_message",
    )
    .eq("id", batchId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return withPreview(auth.supabase, auth.userId, mapBatch(data));
}
