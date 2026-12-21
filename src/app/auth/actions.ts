"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuthClaims } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  error?: string;
  message?: string;
};

function readField(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function safeNextPath(path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) {
    return "/";
  }

  return path;
}

async function getOrigin() {
  const headerStore = await headers();
  const origin = headerStore.get("origin");

  if (origin) {
    return origin;
  }

  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const protocol = headerStore.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${host}`;
}

export async function signIn(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = readField(formData, "email");
  const password = String(formData.get("password") ?? "");
  const nextPath = safeNextPath(readField(formData, "next") || "/");

  if (!email || !password) {
    return { error: "이메일과 비밀번호를 입력해 주세요." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "이메일 인증을 완료한 뒤 로그인해 주세요." };
    }

    return { error: "이메일 또는 비밀번호를 확인해 주세요." };
  }

  redirect(nextPath);
}

export async function signUp(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const nickname = readField(formData, "nickname");
  const email = readField(formData, "email");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!nickname || !email || !password) {
    return { error: "닉네임, 이메일, 비밀번호를 모두 입력해 주세요." };
  }

  if (password.length < 8) {
    return { error: "비밀번호는 8자 이상이어야 합니다." };
  }

  if (password !== confirmPassword) {
    return { error: "비밀번호가 서로 다릅니다." };
  }

  const supabase = await createClient();
  const origin = await getOrigin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { nickname },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    if (error.code === "email_address_invalid") {
      return { error: "이메일 주소를 확인해 주세요." };
    }

    if (
      error.code === "user_already_exists" ||
      error.code === "email_exists"
    ) {
      return { error: "이미 가입된 이메일입니다." };
    }

    if (error.code === "over_email_send_rate_limit") {
      return { error: "확인 메일 발송이 잠시 제한되었습니다. 잠시 후 다시 시도해 주세요." };
    }

    return { error: "회원가입을 완료하지 못했습니다. 입력 내용을 확인해 주세요." };
  }

  if (!data.session) {
    return {
      message:
        "가입 확인 메일을 보냈습니다. 메일의 링크를 누르면 로그인할 수 있습니다.",
    };
  }

  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function updateProfile(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const nickname = readField(formData, "nickname");
  const practiceCount = Number(formData.get("defaultPracticeCount"));

  if (!nickname) {
    return { error: "닉네임을 입력해 주세요." };
  }

  if (!Number.isInteger(practiceCount) || practiceCount < 1 || practiceCount > 100) {
    return { error: "기본 연습 문제 수는 1에서 100 사이여야 합니다." };
  }

  const { supabase, claims } = await getAuthClaims();
  const userId = claims?.sub;

  if (!userId) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      nickname,
      default_practice_count: practiceCount,
    })
    .eq("id", userId);

  if (error) {
    return { error: "설정을 저장하지 못했습니다." };
  }

  revalidatePath("/", "layout");
  revalidatePath("/settings");
  return { message: "설정을 저장했습니다." };
}
