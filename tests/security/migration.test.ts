import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const projectRoot = fileURLToPath(new URL("../..", import.meta.url));
const baseMigration = readFileSync(`${projectRoot}/supabase/migrations/202612260001_create_profiles.sql`, "utf8");
const migration = readFileSync(`${projectRoot}/supabase/migrations/202612260002_security_roles_and_rls.sql`, "utf8");
const adminRoute = readFileSync(`${projectRoot}/app/api/admin/users/route.ts`, "utf8");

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
    expect(adminRoute).toContain("status !== \"active\" || access.profile.role !== \"admin\"");
    expect(adminRoute).toContain("createAdminClient");
    expect(adminRoute).toContain("Você não pode alterar sua própria função");
  });
});
