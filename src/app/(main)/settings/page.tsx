import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { signOut } from "@/app/auth/actions";
import { ProfileForm } from "@/components/auth/AuthForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { getAuthClaims } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "설정",
};

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="설정"
        description="계정과 학습 기본값을 관리합니다."
      />
      <Suspense fallback={<SettingsFallback />}>
        <SettingsContent />
      </Suspense>
    </>
  );
}

async function SettingsContent() {
  const { supabase, claims } = await getAuthClaims();
  const userId = claims?.sub;
  const email = typeof claims?.email === "string" ? claims.email : "";

  if (!userId) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("nickname, default_practice_count")
    .eq("id", userId)
    .maybeSingle();

  return (
    <div className="grid max-w-3xl gap-4">
      <SectionCard title="사용자 정보">
        <p className="mb-4 text-sm text-slate-600">{email}</p>
        <ProfileForm
          nickname={profile?.nickname ?? "학습자"}
          defaultPracticeCount={profile?.default_practice_count ?? 10}
        />
      </SectionCard>
      <SectionCard title="로그아웃">
        <form action={signOut}>
          <button
            type="submit"
            className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700"
          >
            로그아웃
          </button>
        </form>
      </SectionCard>
    </div>
  );
}

function SettingsFallback() {
  return (
    <div className="h-64 max-w-3xl rounded-xl border border-slate-200 bg-white" />
  );
}
