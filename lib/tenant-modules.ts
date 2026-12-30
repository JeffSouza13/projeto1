// Compatibilidade para os consumidores existentes.
export { tenantModuleCatalog, getTenantModule } from "@/modules/core/catalog";
export type { ModuleKey as TenantModuleKey, ModuleStatus as TenantModuleStatus } from "@/modules/core/types";
import type { ModuleKey } from "@/modules/core/types";
export type TenantNavigationModule = { key: ModuleKey; name: string; route: string; icon: string; order: number };
