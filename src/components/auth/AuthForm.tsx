"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  signIn,
  signUp,
  updateProfile,
  type AuthFormState,
} from "@/app/auth/actions";

const initialState: AuthFormState = {};

export function LoginForm({
  nextPath,
  initialError,
}: {
  nextPath: string;
  initialError?: string;
}) {
  const [state, formAction, pending] = useActionState(signIn, {
    error: initialError,
  });

  return (
    <AuthCard
      title="로그인"
      description="등록한 문제와 학습 기록을 보려면 로그인해 주세요."
    >
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="next" value={nextPath} />
        <Field label="이메일" name="email" type="email" autoComplete="email" />
        <Field
          label="비밀번호"
          name="password"
          type="password"
          autoComplete="current-password"
        />
        <FormMessage state={state} />
        <button
          type="submit"
          disabled={pending}
          className="h-11 w-full rounded-lg bg-blue-700 text-sm font-semibold text-white disabled:bg-slate-300"
        >
          {pending ? "로그인 중..." : "로그인"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        계정이 없나요?{" "}
        <Link href="/signup" className="font-medium text-blue-700">
          회원가입
        </Link>
      </p>
    </AuthCard>
  );
}

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signUp, initialState);

  return (
    <AuthCard
      title="회원가입"
      description="개인 문제은행을 사용하려면 계정을 만들어 주세요."
    >
      <form action={formAction} className="space-y-4">
        <Field label="닉네임" name="nickname" type="text" autoComplete="nickname" />
        <Field label="이메일" name="email" type="email" autoComplete="email" />
        <Field
          label="비밀번호"
          name="password"
          type="password"
          autoComplete="new-password"
        />
        <Field
          label="비밀번호 확인"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
        />
        <FormMessage state={state} />
        <button
          type="submit"
          disabled={pending}
          className="h-11 w-full rounded-lg bg-blue-700 text-sm font-semibold text-white disabled:bg-slate-300"
        >
          {pending ? "가입 중..." : "회원가입"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        이미 계정이 있나요?{" "}
        <Link href="/login" className="font-medium text-blue-700">
          로그인
        </Link>
      </p>
    </AuthCard>
  );
}

export function ProfileForm({
  nickname,
  defaultPracticeCount,
}: {
  nickname: string;
  defaultPracticeCount: number;
}) {
  const [state, formAction, pending] = useActionState(
    updateProfile,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <Field
        label="닉네임"
        name="nickname"
        type="text"
        defaultValue={nickname}
        autoComplete="nickname"
      />
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-slate-700">
          기본 연습 문제 수
        </span>
        <select
          name="defaultPracticeCount"
          defaultValue={String(defaultPracticeCount)}
          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
        >
          {[5, 10, 20, 30].map((count) => (
            <option key={count} value={count}>
              {count}문제
            </option>
          ))}
        </select>
      </label>
      <FormMessage state={state} />
      <button
        type="submit"
        disabled={pending}
        className="h-10 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white disabled:bg-slate-300"
      >
        {pending ? "저장 중..." : "저장"}
      </button>
    </form>
  );
}

function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-full items-center justify-center px-4 py-10">
      <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold text-blue-700">Nursing CBT</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-navy-950">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
        <div className="mt-6">{children}</div>
      </section>
    </main>
  );
}

function Field({
  label,
  name,
  type,
  autoComplete,
  defaultValue,
}: {
  label: string;
  name: string;
  type: string;
  autoComplete?: string;
  defaultValue?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-slate-700">{label}</span>
      <input
        name={name}
        type={type}
        required
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
      />
    </label>
  );
}

function FormMessage({ state }: { state: AuthFormState }) {
  if (state.error) {
    return <p className="text-sm text-red-700">{state.error}</p>;
  }

  if (state.message) {
    return <p className="text-sm text-blue-800">{state.message}</p>;
  }

  return null;
}
