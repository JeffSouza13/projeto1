import { getCurrentAccess } from "@/lib/auth/authorization";
import { createAdminClient } from "@/lib/supabase/admin";
import type { TenantContext } from "./types";

// Reconsultado a cada operação. Nenhum contexto de autorização vem do navegador.
export async function getTenantContext(slug: string) {
  const access = await getCurrentAccess();
  const denied = { access, system: null, context: null, reason: "unauthenticated" } as const;
  if (!access.user || access.profile?.status !== "active") return denied;
  const db = createAdminClient();
  const { data: system } = await db.from("child_systems").select("id,client_id,name,slug,status").eq("slug", slug).maybeSingle();
  if (!system) return { ...denied, reason: "system_not_found" } as const;
  const { data: client } = await db.from("clients").select("status").eq("id", system.client_id).maybeSingle();
  if (system.status !== "active" || client?.status !== "active") return { ...denied, system, reason: "system_unavailable" } as const;
  const { data: membership } = await db.from("child_system_memberships").select("role,status").eq("system_id", system.id).eq("user_id", access.user.id).maybeSingle();
  if (membership?.status !== "active") return { ...denied, system, reason: "not_member" } as const;
  const [flags, permissions, assignments] = await Promise.all([
    db.from("system_modules").select("module_key").eq("system_id", system.id).eq("enabled", true),
    db.from("system_permissions").select("id,key"),
    db.from("system_member_permissions").select("permission_id").eq("system_id", system.id).eq("user_id", access.user.id),
  ]);
  if (flags.error || permissions.error || assignments.error) return { ...denied, system, reason: "permission_denied" } as const;
  const assigned = new Set(assignments.data.map(row => row.permission_id));
  const context: TenantContext = {
    systemId: system.id, userId: access.user.id, role: membership.role,
    enabled: new Set(flags.data.map(row => row.module_key)),
    permissions: new Set(permissions.data.filter(row => assigned.has(row.id)).map(row => row.key)),
  };
  return { access, system, context, reason: undefined };
}
