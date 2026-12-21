"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { extractQuestionsFromImage } from "@/lib/ai/vision";
import { isUuid } from "@/lib/questions/parse";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  detectImageType,
  extensionFor,
  getQuestionImageBucket,
  isOwnedImagePath,
  sanitizeFilename,
  type AllowedImageType,
} from "@/lib/storage/images";
import { requireAdmin } from "@/lib/storage/queries";

export type UploadFormState = {
  error?: string;
};

export type AnalyzeFormState = {
  error?: string;
};

function isAllowedImageType(value: string | null): value is AllowedImageType {
  return ALLOWED_IMAGE_TYPES.includes(value as AllowedImageType);
}

export async function uploadQuestionImage(
  _prev: UploadFormState,
  formData: FormData,
): Promise<UploadFormState> {
  const auth = await requireAdmin();

  if (!auth) {
    return { error: "관리자만 이미지를 업로드할 수 있습니다." };
  }

  const file = formData.get("image");

  if (!(file instanceof File) || file.size < 1) {
    return { error: "JPG, PNG, WEBP 이미지를 선택해 주세요." };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return { error: "이미지는 10MB까지 업로드할 수 있습니다." };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = detectImageType(bytes);

  if (!mimeType) {
    return { error: "JPG, PNG, WEBP 형식만 업로드할 수 있습니다." };
  }

  const batchId = crypto.randomUUID();
  const imagePath = `${auth.userId}/${batchId}.${extensionFor(mimeType)}`;
  const bucket = getQuestionImageBucket();

  const { error: uploadError } = await auth.supabase.storage
    .from(bucket)
    .upload(imagePath, bytes, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    return { error: "이미지를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  const { error: insertError } = await auth.supabase.from("extraction_batches").insert({
    id: batchId,
    user_id: auth.userId,
    image_path: imagePath,
    original_filename: sanitizeFilename(file.name),
    mime_type: mimeType,
    file_size_bytes: file.size,
    status: "uploaded",
  });

  if (insertError) {
    await auth.supabase.storage.from(bucket).remove([imagePath]);
    return { error: "업로드 기록을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/admin/upload");
  redirect(`/admin/upload?batch=${batchId}`);
}

export async function analyzeQuestionImage(
  _prev: AnalyzeFormState,
  formData: FormData,
): Promise<AnalyzeFormState> {
  const auth = await requireAdmin();
  const batchId = String(formData.get("batchId") ?? "");

  if (!auth || !isUuid(batchId)) {
    return { error: "관리자만 이미지를 분석할 수 있습니다." };
  }

  const { data } = await auth.supabase
    .from("extraction_batches")
    .select("id, image_path, mime_type, status")
    .eq("id", batchId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!data || !isOwnedImagePath(data.image_path, auth.userId)) {
    return { error: "분석할 이미지를 찾지 못했습니다." };
  }

  if (data.status === "registered") {
    return { error: "이미 등록된 이미지는 다시 분석하지 않습니다." };
  }

  await auth.supabase
    .from("extraction_batches")
    .update({ status: "analyzing", error_message: null })
    .eq("id", batchId)
    .eq("user_id", auth.userId);

  const { data: file, error: downloadError } = await auth.supabase.storage
    .from(getQuestionImageBucket())
    .download(data.image_path);

  if (downloadError || !file) {
    await auth.supabase
      .from("extraction_batches")
      .update({
        status: "failed",
        error_message: "이미지를 불러오지 못했습니다.",
      })
      .eq("id", batchId)
      .eq("user_id", auth.userId);
    return { error: "이미지를 불러오지 못했습니다." };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = detectImageType(bytes);

  if (!mimeType || (data.mime_type && !isAllowedImageType(data.mime_type))) {
    await auth.supabase
      .from("extraction_batches")
      .update({
        status: "failed",
        error_message: "이미지 형식을 확인하지 못했습니다.",
      })
      .eq("id", batchId)
      .eq("user_id", auth.userId);
    return { error: "이미지 형식을 확인하지 못했습니다." };
  }

  try {
    const extraction = await extractQuestionsFromImage({ bytes, mimeType });

    await auth.supabase
      .from("extraction_batches")
      .update({
        status: "review",
        raw_result: extraction,
        error_message: null,
      })
      .eq("id", batchId)
      .eq("user_id", auth.userId);
  } catch {
    await auth.supabase
      .from("extraction_batches")
      .update({
        status: "failed",
        error_message: "이미지 분석에 실패했습니다. 잠시 후 다시 시도해 주세요.",
      })
      .eq("id", batchId)
      .eq("user_id", auth.userId);
    revalidatePath("/admin/upload");
    return { error: "이미지 분석에 실패했습니다. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/admin/upload");
  redirect(`/admin/upload?batch=${batchId}`);
}

export async function deleteQuestionImage(formData: FormData) {
  const auth = await requireAdmin();
  const batchId = String(formData.get("batchId") ?? "");

  if (!auth || !isUuid(batchId)) {
    redirect("/admin/upload");
  }

  const { data } = await auth.supabase
    .from("extraction_batches")
    .select("id, image_path, status")
    .eq("id", batchId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!data) {
    redirect("/admin/upload");
  }

  if (data.status === "registered") {
    redirect(`/admin/upload?batch=${batchId}`);
  }

  if (isOwnedImagePath(data.image_path, auth.userId)) {
    await auth.supabase.storage
      .from(getQuestionImageBucket())
      .remove([data.image_path]);
  }

  await auth.supabase
    .from("extraction_batches")
    .delete()
    .eq("id", batchId)
    .eq("user_id", auth.userId);

  revalidatePath("/admin/upload");
  redirect("/admin/upload");
}
