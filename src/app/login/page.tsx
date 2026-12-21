import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "로그인",
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginFormFromParams searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginFormFromParams({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath =
    params.next && params.next.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : "/";
  const callbackError =
    params.error === "callback"
      ? "로그인 확인에 실패했습니다. 다시 시도해 주세요."
      : undefined;

  return <LoginForm nextPath={nextPath} initialError={callbackError} />;
}

function LoginFallback() {
  return (
    <main className="flex min-h-full items-center justify-center px-4 py-10">
      <div className="h-80 w-full max-w-md rounded-xl border border-slate-200 bg-white" />
    </main>
  );
}
