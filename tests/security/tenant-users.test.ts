import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PATCH } from "../../app/api/app/[slug]/users/route";

const { adminClient, currentAccess } = vi.hoisted(() => ({
  adminClient: vi.fn(),
  currentAccess: vi.fn(),
}));
vi.mock("@/lib/auth/authorization", () => ({
  getCurrentAccess: currentAccess,
  isPlatformManager: () => false,
}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: adminClient }));

const actor = "78d46b02-0d74-41ba-bab4-798a38dc8d1e";
const member = "34fc6997-33c7-4fce-b04a-12fc95e11420";
const target = { system_id: "system-a", user_id: member };

function patch(changes: Record<string, unknown>) {
  return PATCH(
    new NextRequest("http://localhost/api/app/ensaio/users", {
      method: "PATCH",
      body: JSON.stringify({ user_id: member, ...changes }),
    }),
    { params: Promise.resolve({ slug: "ensaio" }) },
  );
}

describe("edição de permissões do Sistema Filho", () => {
  const writes: { table: string; method: string; body: unknown; query: URLSearchParams }[] = [];
  let linked = true;
  let enabled = true;
  let activeSystem = true;
  let activeClient = true;
  let actorMember = true;

  beforeEach(() => {
    linked = enabled = true;
    activeSystem = activeClient = actorMember = true;
    writes.length = 0;
    currentAccess.mockResolvedValue({ user: { id: actor }, profile: { status: "active", role: "user" } });
    // Use o cliente real com transporte local para observar os filtros e as escritas.
    const client = createClient("http://localhost", "test", {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: async (url, init) => {
          const { pathname, searchParams: query } = new URL(String(url));
          const table = pathname.split("/").at(-1)!;
          const method = init?.method ?? "GET";
          if (method !== "GET") {
            const body = init?.body ? JSON.parse(String(init.body)) : null;
            writes.push({ table, method, query, body });
            return new Response(null, { status: 204 });
          }
          if (table === "child_systems") return Response.json([{ id: target.system_id, status: activeSystem ? "active" : "suspended" }]);
          if (table === "clients") return Response.json([{ status: activeClient ? "active" : "inactive" }]);
          if (table === "system_modules") return Response.json(enabled ? [{ module_key: "users" }] : []);
          if (table === "child_system_memberships") {
            if (query.get("user_id") === "eq." + actor)
              return Response.json(actorMember ? [{ role: "admin", status: "active" }] : []);
            const matches = query.get("system_id") === "eq." + target.system_id && query.get("user_id") === "eq." + member;
            return Response.json(linked && matches ? [{ ...target, id: "link", role: "member" }] : []);
          }
          if (table === "system_permissions")
            return Response.json(query.get("key")?.includes("reports.view") ? [{ id: "reports", key: "reports.view" }] : []);
          if (table === "system_member_permissions") return Response.json([{ permission_id: "finance" }]);
          throw new Error("Consulta inesperada a " + table);
        },
      },
    });
    adminClient.mockReturnValue(client);
  });

  it("troca permissões sem atualizar a função ou o status e registra a ação", async () => {
    expect((await patch({ permission_keys: ["reports.view"] })).status).toBe(200);
    expect(writes.map(({ table, method }) => [table, method])).toEqual([
      ["system_member_permissions", "DELETE"],
      ["system_member_permissions", "POST"],
      ["audit_logs", "POST"],
    ]);
    expect(writes[1].body).toEqual([{ ...target, permission_id: "reports" }]);
    expect(writes[2].body).toMatchObject({ actor_user_id: actor, entity_id: "link" });
  });

  it("remove a última permissão apenas do vínculo selecionado", async () => {
    expect((await patch({ permission_keys: [] })).status).toBe(200);
    expect(writes[0].method).toBe("DELETE");
    expect(Object.fromEntries(writes[0].query)).toMatchObject({
      system_id: "eq." + target.system_id, user_id: "eq." + member, permission_id: "in.(finance)",
    });
    expect(writes).toHaveLength(2);
  });

  it("recusa alterações no próprio acesso", async () => {
    expect((await patch({ user_id: actor, permission_keys: [] })).status).toBe(403);
    expect(writes).toHaveLength(0);
  });

  it("recusa usuário sem vínculo neste sistema", async () => {
    linked = false;
    expect((await patch({ permission_keys: [] })).status).toBe(404);
    expect(writes).toHaveLength(0);
  });

  it("recusa módulo desabilitado", async () => {
    enabled = false;
    expect((await patch({ permission_keys: [] })).status).toBe(403);
    expect(writes).toHaveLength(0);
  });

  it("bloqueia suspensão do sistema sem escrever dados", async () => {
    activeSystem = false;
    expect((await patch({ permission_keys: [] })).status).toBe(403);
    expect(writes).toHaveLength(0);
  });
  it("bloqueia cliente inativo sem escrever dados", async () => {
    activeClient = false;
    expect((await patch({ permission_keys: [] })).status).toBe(403);
    expect(writes).toHaveLength(0);
  });
  it("bloqueia usuário sem vínculo no ambiente solicitado", async () => {
    actorMember = false;
    expect((await patch({ permission_keys: [] })).status).toBe(403);
    expect(writes).toHaveLength(0);
  });

  it("rejeita permissão inexistente antes de alterar o vínculo", async () => {
    expect((await patch({ role: "admin", permission_keys: ["invalid.key"] })).status).toBe(400);
    expect(writes).toHaveLength(0);
  });
});
