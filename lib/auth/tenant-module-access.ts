import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentAccess } from "@/lib/auth/authorization";
import { getTenantModule, type TenantModuleKey } from "@/lib/tenant-modules";

export type TenantModuleAccess = {
  access: Awaited<ReturnType<typeof getCurrentAccess>>;
  system: { id: string; client_id: string; name: string; slug: string; status: string } | null;
  role: "admin" | "member" | null;
  allowed: boolean;
  reason?: "unauthenticated" | "system_not_found" | "system_unavailable" | "not_member" | "module_unavailable" | "permission_denied";
};

export async function getTenantModuleAccess(slug: string, moduleKey: TenantModuleKey, action: "view" | "manage" = "view"): Promise<TenantModuleAccess> {
  const access = await getCurrentAccess();
  if (!access.user || !access.profile || access.profile.status !== "active") return { access, system: null, role: null, allowed: false, reason: "unauthenticated" };
  const definition = getTenantModule(moduleKey);
  if (!definition) return { access, system: null, role: null, allowed: false, reason: "module_unavailable" };
  const admin = createAdminClient();
  const { data: system } = await admin.from("child_systems").select("id,client_id,name,slug,status").eq("slug", slug).maybeSingle();
  if (!system) return { access, system: null, role: null, allowed: false, reason: "system_not_found" };
  const { data: client } = await admin.from("clients").select("status").eq("id", system.client_id).maybeSingle();
  if (system.status !== "active" || client?.status !== "active") return { access, system, role: null, allowed: false, reason: "system_unavailable" };
  const { data: membership } = await admin.from("child_system_memberships").select("role,status").eq("system_id", system.id).eq("user_id", access.user.id).maybeSingle();
  if (!membership || membership.status !== "active") return { access, system, role: null, allowed: false, reason: "not_member" };
  const { data: enabledModule } = await admin.from("system_modules").select("enabled").eq("system_id", system.id).eq("module_key", moduleKey).maybeSingle();
  if (!enabledModule?.enabled) return { access, system, role: membership.role, allowed: false, reason: "module_unavailable" };
  if (membership.role === "admin") return { access, system, role: "admin", allowed: true };
  const requiredPermission = action === "manage" ? ("managePermission" in definition ? definition.managePermission : undefined) : definition.viewPermission;
  if (!requiredPermission) return { access, system, role: "member", allowed: false, reason: "permission_denied" };
  const { data: permission } = await admin.from("system_permissions").select("id").eq("key", requiredPermission).maybeSingle();
  if (!permission) return { access, system, role: "member", allowed: false, reason: "permission_denied" };
  const { data: assignment } = await admin.from("system_member_permissions").select("id").eq("system_id", system.id).eq("user_id", access.user.id).eq("permission_id", permission.id).maybeSingle();
  return { access, system, role: "member", allowed: Boolean(assignment), reason: assignment ? undefined : "permission_denied" };
}
