import { tenantModuleCatalog } from "./catalog";
import type { ModuleDefinition, TenantContext } from "./types";

export function moduleEnabled(key: string, enabled: ReadonlySet<string>, catalog: readonly ModuleDefinition[] = tenantModuleCatalog, visiting = new Set<string>()): boolean {
  const definition = catalog.find(item => item.key === key);
  if (!definition || definition.status !== "available" || !enabled.has(key) || visiting.has(key)) return false;
  const next = new Set(visiting).add(key);
  return definition.dependencies.every(dependency => moduleEnabled(dependency, enabled, catalog, next));
}
export function canUseModule(context: TenantContext, key: string, action: "view" | "manage" = "view"): boolean {
  const definition = tenantModuleCatalog.find(item => item.key === key);
  if (!definition || !moduleEnabled(key, context.enabled)) return false;
  const permission = action === "view" ? definition.viewPermission : definition.managePermission;
  return Boolean(permission && (context.role === "admin" || context.permissions.has(permission)));
}
export function availableNavigation(context: TenantContext) {
  return tenantModuleCatalog.filter(definition => canUseModule(context, definition.key)).sort((a,b) => a.order-b.order);
}
