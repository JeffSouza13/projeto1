import { createServerSupabaseClient } from "@/lib/supabase/server";

export type AccessProfile = { id: string; full_name: string; role: "admin" | "user"; status: "active" | "inactive"; created_at: string; updated_at: string };

export async function getCurrentAccess() {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return { user: null, profile: null };
  const { data: profile, error } = await supabase.from("profiles").select("id, full_name, role, status, created_at, updated_at").eq("id", user.id).maybeSingle();
  if (error || !profile) return { user, profile: null };
  return { user, profile: profile as AccessProfile };
}

export async function isCurrentAdmin() {
  const access = await getCurrentAccess();
  return Boolean(access.user && access.profile?.role === "admin" && access.profile.status === "active");
}
