import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PUT } from "../../app/api/admin/systems/[id]/modules/route";
const mocks = vi.hoisted(() => ({ admin: vi.fn(), permission: vi.fn(), invalidate: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.admin }));
vi.mock("@/lib/auth/authorization", () => ({ requirePlatformPermission: mocks.permission }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.invalidate }));
describe("ativação pelo Sistema Pai", () => {
  const flags = new Map<string, boolean>();
  let audit = 0;
  let deletes = 0;
  beforeEach(() => {
    flags.clear();
    flags.set("b:clients", true);
    audit = deletes = 0;
    mocks.invalidate.mockClear();
    mocks.permission.mockResolvedValue({ access: { user: { id: "owner" } }, allowed: true });
    mocks.admin.mockReturnValue(createClient("http://localhost", "fixture", {
      auth: { persistSession: false },
      global: { fetch: async (url, init) => {
        const table = new URL(String(url)).pathname.split("/").at(-1);
        if (init?.method === "DELETE") deletes++;
        if (table === "child_systems") return Response.json([{ id: "a", slug: "ambiente-a", client_id: "client-a" }]);
        if (table === "system_modules") {
          for (const row of JSON.parse(String(init?.body)))
            flags.set(row.system_id + ":" + row.module_key, row.enabled);
          return new Response(null, { status: 204 });
        }
        if (table === "audit_logs") { audit++; return new Response(null, { status: 204 }); }
        throw new Error("Operação inesperada");
      } },
    }));
  });
  const put = (modules: string[]) => PUT(new NextRequest("http://localhost/api/admin/systems/a/modules", {
    method: "PUT", body: JSON.stringify({ modules }),
  }), { params: Promise.resolve({ id: "a" }) });
  it("habilita e desabilita flags de um único sistema, audita e invalida o layout", async () => {
    expect((await put(["clients"])).status).toBe(200);
    expect(flags.get("a:clients")).toBe(true);
    expect((await put([])).status).toBe(200);
    expect(flags.get("a:clients")).toBe(false);
    expect(flags.get("b:clients")).toBe(true);
    expect(audit).toBe(2);
    expect(deletes).toBe(0);
    expect(mocks.invalidate).toHaveBeenCalledWith("/app/ambiente-a", "layout");
  });
  it("não permite ativar funcionalidade indisponível", async () => {
    expect((await put(["patients"])).status).toBe(400);
    expect(flags.size).toBe(1);
    expect(audit).toBe(0);
  });
  it("não permite alteração por usuário sem permissão administrativa", async () => {
    mocks.permission.mockResolvedValue({ access: { user: { id: "tenant" } }, allowed: false });
    expect((await put(["clients"])).status).toBe(403);
    expect(flags.size).toBe(1);
  });
});
