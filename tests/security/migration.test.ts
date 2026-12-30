import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { tenantModuleCatalog } from "../../lib/tenant-modules";

const projectRoot = fileURLToPath(new URL("../..", import.meta.url));
const baseMigration = readFileSync(`${projectRoot}/supabase/migrations/202612260001_create_profiles.sql`, "utf8");
const migration = readFileSync(`${projectRoot}/supabase/migrations/202612260002_security_roles_and_rls.sql`, "utf8");
const parentChildMigration = readFileSync(`${projectRoot}/supabase/migrations/202612280001_parent_child_access.sql`, "utf8");
const foundationMigration = readFileSync(`${projectRoot}/supabase/migrations/202612280003_platform_management_foundation.sql`, "utf8");
const systemPermissionsMigration = readFileSync(`${projectRoot}/supabase/migrations/202612280006_system_permissions.sql`, "utf8");
const adminRoute = readFileSync(`${projectRoot}/app/api/admin/users/route.ts`, "utf8");
const tenantModulesMigration = readFileSync(`${projectRoot}/supabase/migrations/20261230124356_nucleo_tenant_modules.sql`, "utf8");
const tenantModuleApi = readFileSync(`${projectRoot}/app/api/app/[slug]/route.ts`, "utf8");

describe("authorization safeguards", () => {
  it("keeps role and status protected at database level", () => {
    expect(baseMigration).toContain("enable row level security");
    expect(migration).toContain("private.is_admin");
    expect(migration).toContain("profiles_protect_fields");
    expect(migration).toContain("revoke insert, delete on public.profiles from anon, authenticated");
    expect(migration).not.toContain("auth.role()");
  });

  it("requires server authorization before administrative operations", () => {
    expect(adminRoute).toContain("getCurrentAccess");
    expect(adminRoute).toContain("[\"owner\", \"platform_staff\"].includes(access.profile.role)");
    expect(adminRoute).toContain("createAdminClient");
    expect(adminRoute).toContain("Você não pode alterar sua própria função");
  });

  it("keeps child-system access isolated by membership", () => {
    expect(parentChildMigration).toContain("create table if not exists public.child_systems");
    expect(parentChildMigration).toContain("create table if not exists public.child_system_memberships");
    expect(parentChildMigration).toContain("private.has_child_system_access");
    expect(parentChildMigration).toContain("enable row level security");
    expect(parentChildMigration).toContain("revoke insert, update, delete on public.child_system_memberships");
  });

  it("keeps platform management tables protected", () => {
    expect(foundationMigration).toContain("create table if not exists public.clients");
    expect(foundationMigration).toContain("create table if not exists public.platform_permissions");
    expect(foundationMigration).toContain("create table if not exists public.audit_logs");
    expect(foundationMigration).toContain("private.has_platform_permission");
    expect(foundationMigration).toContain("alter table public.audit_logs enable row level security");
    expect(foundationMigration).toContain("revoke insert, update, delete on public.clients");
  });

  it("keeps child-system permissions protected", () => {
    expect(systemPermissionsMigration).toContain("create table if not exists public.system_permissions");
    expect(systemPermissionsMigration).toContain("create table if not exists public.system_member_permissions");
    expect(systemPermissionsMigration).toContain("private.has_system_permission");
    expect(systemPermissionsMigration).toContain("alter table public.system_member_permissions enable row level security");
    expect(systemPermissionsMigration).toContain("revoke insert, update, delete on public.system_member_permissions");
  });

  it("defines only implemented child modules in one catalog", () => {
    expect(tenantModuleCatalog.filter(module => module.status === "available").map((module) => module.key)).toEqual(["agenda", "clients", "finance", "reports", "users"]);
    expect(tenantModuleCatalog.every((module) => module.route.length > 0 && module.icon.length > 0)).toBe(true);
  });

  it("scopes child module tables by system, enabled flag, membership and permission", () => {
    expect(tenantModulesMigration).toContain("create or replace function private.has_enabled_system_module");
    expect(tenantModulesMigration).toContain("alter table public.tenant_customers enable row level security");
    expect(tenantModulesMigration).toContain("private.has_system_permission(system_id,'clients.view')");
    expect(tenantModulesMigration).toContain("private.has_system_permission(system_id,'agenda.manage')");
    expect(tenantModulesMigration).toContain("private.has_system_permission(system_id,'finance.view')");
    expect(tenantModuleApi).toContain("getTenantModuleAccess");
    expect(tenantModuleApi).toContain(".eq(\"system_id\", auth.system.id)");
  });
});
