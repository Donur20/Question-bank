import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { isAdminClaim } from "@/lib/auth/roles";
import { getAuthClaims } from "@/lib/supabase/auth";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}

async function AuthenticatedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { supabase, claims } = await getAuthClaims();
  const userId = claims?.sub;

  if (!userId) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("nickname")
    .eq("id", userId)
    .maybeSingle();

  return (
    <AppShell
      nickname={profile?.nickname ?? "학습자"}
      isAdmin={isAdminClaim(claims)}
    >
      {children}
    </AppShell>
  );
}

function ShellFallback() {
  return (
    <div className="min-h-full bg-background">
      <div className="h-16 border-b border-slate-200 bg-white" />
    </div>
  );
}
