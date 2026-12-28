import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requirePlatformPermission } from "@/lib/auth/authorization";
import { createAdminClient } from "@/lib/supabase/admin";

const moduleCatalog = [
  { key: "agenda", name: "Agendamentos" },
  { key: "clients", name: "Clientes" },
  { key: "finance", name: "Financeiro" },
  { key: "reports", name: "Relatórios" },
  { key: "users", name: "Usuários" },
] as const;

const updateSchema = z.object({ modules: z.array(z.enum(moduleCatalog.map((module) => module.key) as [string, ...string[]])).max(moduleCatalog.length) });

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePlatformPermission("systems.view");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const { id } = await context.params;
  const admin = createAdminClient();
  const [{ data: system }, { data: enabled, error }] = await Promise.all([
    admin.from("child_systems").select("id, name, slug").eq("id", id).maybeSingle(),
    admin.from("system_modules").select("module_key").eq("system_id", id).eq("enabled", true),
  ]);
  if (!system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  if (error) return NextResponse.json({ error: "Não foi possível consultar os módulos." }, { status: 500 });
  return NextResponse.json({ system, catalog: moduleCatalog, enabled: (enabled || []).map((module) => module.module_key) });
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePlatformPermission("systems.update");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Você não possui permissão para editar módulos." }, { status: 403 });
  const { id } = await context.params;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Seleção de módulos inválida." }, { status: 400 });
  const admin = createAdminClient();
  const { data: system } = await admin.from("child_systems").select("id, client_id, name").eq("id", id).maybeSingle();
  if (!system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  const selected = new Set(parsed.data.modules);
  const rows = moduleCatalog.map((module) => ({ system_id: id, module_key: module.key, enabled: selected.has(module.key) }));
  const { error } = await admin.from("system_modules").upsert(rows, { onConflict: "system_id,module_key" });
  if (error) return NextResponse.json({ error: "Não foi possível atualizar os módulos." }, { status: 500 });
  await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: system.client_id, system_id: id, action: "system.modules_updated", entity_type: "system_modules", entity_id: id, metadata: { modules: parsed.data.modules } });
  return NextResponse.json({ enabled: parsed.data.modules });
}
