import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requirePlatformPermission } from "@/lib/auth/authorization";
import { createAdminClient } from "@/lib/supabase/admin";

const colorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use uma cor hexadecimal válida.");
const settingsSchema = z.object({
  company_name: z.string().trim().min(2).max(120),
  primary_color: colorSchema,
  secondary_color: colorSchema,
  contact_email: z.string().trim().email().or(z.literal("")),
  contact_phone: z.string().trim().max(30),
});

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePlatformPermission("systems.view");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const { id } = await context.params;
  const admin = createAdminClient();
  const [{ data: system }, { data: settings, error }] = await Promise.all([
    admin.from("child_systems").select("id, name, slug").eq("id", id).maybeSingle(),
    admin.from("system_settings").select("company_name, primary_color, secondary_color, contact_email, contact_phone").eq("system_id", id).maybeSingle(),
  ]);
  if (!system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  if (error) return NextResponse.json({ error: "Não foi possível consultar as configurações." }, { status: 500 });
  return NextResponse.json({ system, settings: settings || { company_name: system.name, primary_color: "#22766c", secondary_color: "#17202a", contact_email: "", contact_phone: "" } });
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePlatformPermission("systems.update");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Você não possui permissão para editar configurações." }, { status: 403 });
  const { id } = await context.params;
  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const admin = createAdminClient();
  const { data: system } = await admin.from("child_systems").select("id, client_id").eq("id", id).maybeSingle();
  if (!system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  const { data, error } = await admin.from("system_settings").upsert({ system_id: id, ...parsed.data }, { onConflict: "system_id" }).select().single();
  if (error) return NextResponse.json({ error: "Não foi possível salvar as configurações." }, { status: 500 });
  await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: system.client_id, system_id: id, action: "system.settings_updated", entity_type: "system_settings", entity_id: data.id, metadata: { company_name: data.company_name, primary_color: data.primary_color, secondary_color: data.secondary_color } });
  return NextResponse.json({ settings: data });
}
