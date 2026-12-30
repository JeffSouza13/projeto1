import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type PlatformRole = "owner" | "platform_staff" | "user";
export type AccessProfile = { id: string; full_name: string; role: PlatformRole; status: "active" | "inactive"; created_at: string; updated_at: string };
export type AuthorizedChildSystem = { id: string; name: string; slug: string; status: "active" | "inactive"; role?: "admin" | "member" };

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
  return Boolean(access.user && access.profile && ["owner", "platform_staff"].includes(access.profile.role) && access.profile.status === "active");
}

export function isPlatformManager(profile: AccessProfile | null) {
  return Boolean(profile && profile.status === "active" && ["owner", "platform_staff"].includes(profile.role));
}

export async function requirePlatformPermission(permission: string) {
  const access = await getCurrentAccess();
  if (!access.user || !access.profile || access.profile.status !== "active") return { access, allowed: false };
  if (access.profile.role === "owner") return { access, allowed: true };
  if (access.profile.role !== "platform_staff") return { access, allowed: false };
  const admin = createAdminClient();
  const { data: permissionRow } = await admin.from("platform_permissions").select("id").eq("key", permission).maybeSingle();
  if (!permissionRow) return { access, allowed: false };
  const { data: assignment } = await admin.from("platform_member_permissions").select("id").eq("user_id", access.user.id).eq("permission_id", permissionRow.id).maybeSingle();
  return { access, allowed: Boolean(assignment) };
}

export async function getAuthorizedChildSystems() {
  const access = await getCurrentAccess();
  if (!access.user || !access.profile || access.profile.status !== "active") return { access, systems: [] as AuthorizedChildSystem[] };
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.from("child_systems").select("id, name, slug, status").eq("status", "active").order("name");
  if (error || !data) return { access, systems: [] as AuthorizedChildSystem[] };
  if (isPlatformManager(access.profile)) return { access, systems: data as AuthorizedChildSystem[] };
  const { data: memberships } = await supabase.from("child_system_memberships").select("system_id, role").eq("user_id", access.user.id).eq("status", "active");
  const roles = new Map((memberships || []).map((membership) => [membership.system_id, membership.role as "admin" | "member"]));
  return { access, systems: (data as AuthorizedChildSystem[]).filter((system) => roles.has(system.id)).map((system) => ({ ...system, role: roles.get(system.id) })) };
}

export async function resolvePostLoginPath() {
  const { access, systems } = await getAuthorizedChildSystems();
  if (!access.user || !access.profile || access.profile.status !== "active") return "/login?error=perfil-invalido";
  if (isPlatformManager(access.profile)) return "/dashboard";
  if (systems.length === 1) return `/app/${systems[0].slug}`;
  if (systems.length > 1) return "/select-environment";
  const supabase = await createServerSupabaseClient();
  const { data: memberships } = await supabase.from("child_system_memberships").select("system_id").eq("user_id", access.user.id).eq("status", "active");
  if (memberships?.length) {
    const admin = createAdminClient();
    const { data: unavailable } = await admin.from("child_systems").select("slug,status").in("id", memberships.map((item) => item.system_id)).eq("status", "suspended").limit(1).maybeSingle();
    if (unavailable) return `/access-unavailable?system=${encodeURIComponent(unavailable.slug)}`;
  }
  return "/access-pending";
}
