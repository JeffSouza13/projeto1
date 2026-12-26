import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient(); const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("full_name, role, status, created_at").eq("id", user.id).maybeSingle();
  if (!profile || profile.status === "inactive") redirect("/login");
  return <DashboardShell userName={profile.full_name} email={user.email || ""} createdAt={profile.created_at || user.created_at} isAdmin={profile.role === "admin"} />;
}
