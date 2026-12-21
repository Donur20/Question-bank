import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function getAuthClaims() {
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, claims: data?.claims ?? null };
}
