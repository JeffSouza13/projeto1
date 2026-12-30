import { getTenantContext } from "@/modules/core/context";
import { canUseModule, moduleEnabled } from "@/modules/core/policy";
import type { ModuleKey } from "@/modules/core/types";
export async function getTenantModuleAccess(slug: string, moduleKey: ModuleKey, action: "view" | "manage" = "view") {
  const result = await getTenantContext(slug);
  const role = result.context?.role ?? null;
  if (!result.context) return { ...result, role, allowed: false };
  const allowed = canUseModule(result.context, moduleKey, action);
  const reason = allowed ? undefined : moduleEnabled(moduleKey, result.context.enabled) ? "permission_denied" : "module_unavailable";
  return { ...result, role, allowed, reason };
}
export type TenantModuleAccess = Awaited<ReturnType<typeof getTenantModuleAccess>>;
