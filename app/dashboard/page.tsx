import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { createAdminClient } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, status, created_at")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile || profile.status === "inactive") redirect("/login");
  const isAdmin = profile.role !== "user";
  const admin = isAdmin ? createAdminClient() : null;
  const [clients, systems, activeSystems, suspendedSystems, childUsers, staff] =
    admin
      ? await Promise.all([
          admin.from("clients").select("id", { count: "exact", head: true }),
          admin
            .from("child_systems")
            .select("id", { count: "exact", head: true }),
          admin
            .from("child_systems")
            .select("id", { count: "exact", head: true })
            .eq("status", "active"),
          admin
            .from("child_systems")
            .select("id", { count: "exact", head: true })
            .eq("status", "suspended"),
          admin
            .from("child_system_memberships")
            .select("user_id", { count: "exact", head: true }),
          admin
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .eq("role", "platform_staff"),
        ])
      : [null, null, null, null, null, null];
  return (
    <DashboardShell
      userName={profile.full_name}
      email={user.email || ""}
      createdAt={profile.created_at || user.created_at}
      isAdmin={isAdmin}
      stats={
        isAdmin
          ? {
              clients: clients?.count || 0,
              systems: systems?.count || 0,
              activeSystems: activeSystems?.count || 0,
              suspendedSystems: suspendedSystems?.count || 0,
              childUsers: childUsers?.count || 0,
              staff: staff?.count || 0,
            }
          : undefined
      }
    />
  );
}
