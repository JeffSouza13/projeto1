import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { requirePlatformPermission } from "@/lib/auth/authorization";
import { systemProvisionSchema, systemSchema } from "@/schemas/platform";

export async function GET() {
  const auth = await requirePlatformPermission("systems.view");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const { data, error } = await createAdminClient().from("child_systems").select("id, name, slug, client_id, system_type, description, access_domain, status, created_at, suspended_at, suspension_reason, clients(company_name), child_system_memberships(count)").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Não foi possível consultar os sistemas." }, { status: 500 });
  return NextResponse.json({ systems: data || [] });
}

export async function POST(request: NextRequest) {
  const auth = await requirePlatformPermission("systems.create");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Você não possui permissão para criar sistemas." }, { status: 403 });
  const parsed = systemProvisionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const admin = createAdminClient();
  const base = parsed.data.name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36) || "sistema";
  const payload = { ...parsed.data, slug: `${base}-${crypto.randomUUID().slice(0, 8)}` };
  const { data, error } = await admin.rpc("provision_child_system", { payload, actor: auth.access.user.id });
  if (error) return NextResponse.json({ error: error.code === "23505" ? "Este identificador já está em uso." : "Não foi possível criar o sistema." }, { status: 500 });
  return NextResponse.json({ system: data }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requirePlatformPermission("systems.update");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Você não possui permissão para editar sistemas." }, { status: 403 });
  const parsed = systemSchema.partial().extend({ id: z.string().uuid(), status: z.enum(["active", "suspended", "implementing", "archived"]).optional() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const { id, ...changes } = parsed.data;
  const admin = createAdminClient();
  const { data, error } = await admin.from("child_systems").update(changes).eq("id", id).select().single();
  if (error) return NextResponse.json({ error: "Não foi possível atualizar o sistema." }, { status: 500 });
  await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: data.client_id, system_id: id, action: "system.updated", entity_type: "child_system", entity_id: id });
  return NextResponse.json({ system: data });
}
