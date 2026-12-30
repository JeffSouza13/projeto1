import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePlatformPermission } from "@/lib/auth/authorization";
import { createAdminClient } from "@/lib/supabase/admin";
import { tenantModuleCatalog } from "@/lib/tenant-modules";

const keys = tenantModuleCatalog.map((module) => module.key) as [string, ...string[]];
const updateSchema = z.object({ modules: z.array(z.enum(keys)).max(keys.length) });

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePlatformPermission("systems.view");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const { id } = await context.params;
  const admin = createAdminClient();
  const [{ data: system }, { data: enabled, error }] = await Promise.all([
    admin.from("child_systems").select("id,name,slug").eq("id", id).maybeSingle(),
    admin.from("system_modules").select("module_key").eq("system_id", id).eq("enabled", true),
  ]);
  if (!system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  if (error) return NextResponse.json({ error: "Não foi possível consultar os módulos." }, { status: 500 });
  return NextResponse.json({ system, catalog: tenantModuleCatalog, enabled: (enabled || []).map((module) => module.module_key) });
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePlatformPermission("systems.update");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Você não possui permissão para editar módulos." }, { status: 403 });
  const { id } = await context.params;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Seleção de módulos inválida." }, { status: 400 });
  const admin = createAdminClient();
  const { data: system } = await admin.from("child_systems").select("id,client_id,name,slug").eq("id", id).maybeSingle();
  if (!system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  const selected = new Set(parsed.data.modules);
  const updatedAt = new Date().toISOString();
  const rows = tenantModuleCatalog.map((module) => ({ system_id: id, module_key: module.key, enabled: selected.has(module.key), updated_at: updatedAt }));
  const { error } = await admin.from("system_modules").upsert(rows, { onConflict: "system_id,module_key" });
  if (error) return NextResponse.json({ error: "Não foi possível atualizar os módulos." }, { status: 500 });
  const { error: auditError } = await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: system.client_id, system_id: id, action: "system.modules_updated", entity_type: "system_modules", entity_id: id, metadata: { modules: parsed.data.modules } });
  if (auditError) return NextResponse.json({ error: "Módulos salvos, mas não foi possível registrar a auditoria." }, { status: 500 });
  revalidatePath(`/app/${system.slug}`, "layout");
  return NextResponse.json({ enabled: parsed.data.modules });
}
