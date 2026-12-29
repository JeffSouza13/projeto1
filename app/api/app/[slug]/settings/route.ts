import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAccess, isPlatformManager, requirePlatformPermission } from "@/lib/auth/authorization";
import { createAdminClient } from "@/lib/supabase/admin";

const settingsSchema = z.object({ company_name: z.string().trim().min(2).max(120), primary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/), secondary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/), contact_email: z.string().trim().email().or(z.literal("")), contact_phone: z.string().trim().max(30) });

async function getContext(slug: string, permission?: "settings.view" | "settings.manage") {
  const access = await getCurrentAccess();
  if (!access.user || !access.profile || access.profile.status !== "active") return { access, system: null, allowed: false };
  const admin = createAdminClient();
  const { data: system } = await admin.from("child_systems").select("id, client_id, name, status").eq("slug", slug).maybeSingle();
  if (!system) return { access, system: null, allowed: false };
  if (isPlatformManager(access.profile)) {
    const { allowed } = await requirePlatformPermission(permission === "settings.manage" ? "systems.update" : "systems.view");
    return { access, system, allowed };
  }
  const { data: membership } = await admin.from("child_system_memberships").select("role, status").eq("system_id", system.id).eq("user_id", access.user.id).maybeSingle();
  if (membership?.status !== "active" || system.status !== "active") return { access, system, allowed: false };
  if (membership.role === "admin") return { access, system, allowed: true };
  if (!permission) return { access, system, allowed: false };
  const { data: permissionRow } = await admin.from("system_permissions").select("id").eq("key", permission).maybeSingle();
  if (!permissionRow) return { access, system, allowed: false };
  const { data: assignment } = await admin.from("system_member_permissions").select("id").eq("system_id", system.id).eq("user_id", access.user.id).eq("permission_id", permissionRow.id).maybeSingle();
  return { access, system, allowed: Boolean(assignment) };
}

export async function GET(_request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const auth = await getContext((await context.params).slug, "settings.view");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const { data, error } = await createAdminClient().from("system_settings").select("company_name, primary_color, secondary_color, contact_email, contact_phone").eq("system_id", auth.system.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Não foi possível consultar as configurações." }, { status: 500 });
  return NextResponse.json({ can_manage: (await getContext((await context.params).slug, "settings.manage")).allowed, settings: data || { company_name: auth.system.name, primary_color: "#22766c", secondary_color: "#17202a", contact_email: "", contact_phone: "" } });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const auth = await getContext((await context.params).slug, "settings.manage");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  if (!auth.allowed) return NextResponse.json({ error: "Você não possui permissão para alterar configurações." }, { status: 403 });
  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const admin = createAdminClient();
  const { data, error } = await admin.from("system_settings").upsert({ system_id: auth.system.id, ...parsed.data }, { onConflict: "system_id" }).select().single();
  if (error) return NextResponse.json({ error: "Não foi possível salvar as configurações." }, { status: 500 });
  await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: auth.system.client_id, system_id: auth.system.id, action: "tenant.settings_updated", entity_type: "system_settings", entity_id: data.id, metadata: { company_name: data.company_name, primary_color: data.primary_color, secondary_color: data.secondary_color } });
  return NextResponse.json({ settings: data });
}
