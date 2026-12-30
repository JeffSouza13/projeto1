import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTenantModuleAccess } from "@/lib/auth/tenant-module-access";
import { getTenantModule, type TenantModuleKey } from "@/lib/tenant-modules";

const clientCreate = z.object({ full_name: z.string().trim().min(2).max(160), email: z.string().trim().email().or(z.literal("")), phone: z.string().trim().max(40), notes: z.string().trim().max(2000) });
const appointmentCreate = z.object({ title: z.string().trim().min(2).max(160), customer_name: z.string().trim().max(160), starts_at: z.string().datetime({ offset: true }), notes: z.string().trim().max(2000) });
const financeCreate = z.object({ description: z.string().trim().min(2).max(180), direction: z.enum(["income","expense"]), amount: z.coerce.number().finite().positive().max(9999999999.99), due_on: z.string().date(), notes: z.string().trim().max(2000) });

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const definition = getTenantModule(request.nextUrl.searchParams.get("module") || "");
  if (!definition || definition.key === "users") return NextResponse.json({ error: "Módulo indisponível." }, { status: 404 });
  const auth = await getTenantModuleAccess(slug, definition.key as TenantModuleKey, "view");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.system) return NextResponse.json({ error: "Sistema não encontrado ou indisponível." }, { status: 404 });
  if (!auth.allowed) return NextResponse.json({ error: auth.reason === "module_unavailable" ? "Este módulo está desabilitado neste sistema." : "Você não possui permissão para acessar este módulo." }, { status: 403 });
  const db = createAdminClient();
  if (definition.key === "reports") {
    const [customers, appointments, upcoming, finance] = await Promise.all([
      db.from("tenant_customers").select("id", { count: "exact", head: true }).eq("system_id", auth.system.id).eq("status", "active"),
      db.from("tenant_appointments").select("id", { count: "exact", head: true }).eq("system_id", auth.system.id),
      db.from("tenant_appointments").select("id", { count: "exact", head: true }).eq("system_id", auth.system.id).eq("status", "scheduled").gte("starts_at", new Date().toISOString()),
      db.from("tenant_finance_entries").select("id", { count: "exact", head: true }).eq("system_id", auth.system.id).eq("status", "pending"),
    ]);
    if (customers.error || appointments.error || upcoming.error || finance.error) return NextResponse.json({ error: "Não foi possível gerar os indicadores deste ambiente." }, { status: 500 });
    return NextResponse.json({ summary: { active_customers: customers.count || 0, appointments: appointments.count || 0, upcoming_appointments: upcoming.count || 0, pending_finance_entries: finance.count || 0 } });
  }
  const table = definition.key === "clients" ? "tenant_customers" : definition.key === "agenda" ? "tenant_appointments" : "tenant_finance_entries";
  const orderColumn = definition.key === "clients" ? "created_at" : definition.key === "agenda" ? "starts_at" : "due_on";
  const { data, error } = await db.from(table).select("*").eq("system_id", auth.system.id).order(orderColumn, { ascending: definition.key === "agenda" }).limit(200);
  if (error) return NextResponse.json({ error: "Não foi possível consultar os registros do módulo." }, { status: 500 });
  return NextResponse.json({ items: data || [] });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const body = await request.json().catch(() => null);
  const key = typeof body?.module === "string" ? body.module : "";
  const definition = getTenantModule(key);
  if (!definition || definition.key === "users" || definition.key === "reports") return NextResponse.json({ error: "Este módulo não aceita novos registros." }, { status: 404 });
  const auth = await getTenantModuleAccess(slug, definition.key as TenantModuleKey, "manage");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.system) return NextResponse.json({ error: "Sistema não encontrado ou indisponível." }, { status: 404 });
  if (!auth.allowed) return NextResponse.json({ error: "Módulo desabilitado ou permissão insuficiente." }, { status: 403 });
  const admin = createAdminClient();
  if (definition.key === "clients") {
    const parsed = clientCreate.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
    const { data, error } = await admin.from("tenant_customers").insert({ system_id: auth.system.id, ...parsed.data }).select().single();
    if (error) return NextResponse.json({ error: "Não foi possível cadastrar o cliente deste estabelecimento." }, { status: 500 });
    await audit(admin, auth.access.user.id, auth.system.id, "tenant.customer_created", data.id);
    return NextResponse.json({ item: data }, { status: 201 });
  }
  if (definition.key === "agenda") {
    const parsed = appointmentCreate.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
    const { data, error } = await admin.from("tenant_appointments").insert({ system_id: auth.system.id, ...parsed.data }).select().single();
    if (error) return NextResponse.json({ error: "Não foi possível criar o agendamento." }, { status: 500 });
    await audit(admin, auth.access.user.id, auth.system.id, "tenant.appointment_created", data.id);
    return NextResponse.json({ item: data }, { status: 201 });
  }
  const parsed = financeCreate.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const { data, error } = await admin.from("tenant_finance_entries").insert({ system_id: auth.system.id, ...parsed.data }).select().single();
  if (error) return NextResponse.json({ error: "Não foi possível criar o lançamento financeiro." }, { status: 500 });
  await audit(admin, auth.access.user.id, auth.system.id, "tenant.finance_entry_created", data.id);
  return NextResponse.json({ item: data }, { status: 201 });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const parsed = z.object({ module: z.string(), id: z.string().uuid(), status: z.string() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Alteração inválida." }, { status: 400 });
  const definition = getTenantModule(parsed.data.module);
  if (!definition || !("managePermission" in definition) || !definition.managePermission || !["clients","agenda","finance"].includes(definition.key)) return NextResponse.json({ error: "Módulo indisponível." }, { status: 404 });
  const statusSchema = definition.key === "clients" ? z.enum(["active","inactive"]) : definition.key === "agenda" ? z.enum(["scheduled","completed","canceled"]) : z.enum(["pending","paid","canceled"]);
  const status = statusSchema.safeParse(parsed.data.status);
  if (!status.success) return NextResponse.json({ error: "Estado de registro inválido." }, { status: 400 });
  const auth = await getTenantModuleAccess(slug, definition.key as TenantModuleKey, "manage");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.system) return NextResponse.json({ error: "Sistema não encontrado ou indisponível." }, { status: 404 });
  if (!auth.allowed) return NextResponse.json({ error: "Módulo desabilitado ou permissão insuficiente." }, { status: 403 });
  const table = definition.key === "clients" ? "tenant_customers" : definition.key === "agenda" ? "tenant_appointments" : "tenant_finance_entries";
  const admin = createAdminClient();
  const { data, error } = await admin.from(table).update({ status: status.data, updated_at: new Date().toISOString() }).eq("id", parsed.data.id).eq("system_id", auth.system.id).select().maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Registro não encontrado neste sistema." }, { status: 404 });
  await audit(admin, auth.access.user.id, auth.system.id, `tenant.${definition.key}_updated`, data.id);
  return NextResponse.json({ item: data });
}

async function audit(admin: ReturnType<typeof createAdminClient>, actor: string, systemId: string, action: string, entityId: string) {
  await admin.from("audit_logs").insert({ actor_user_id: actor, system_id: systemId, action, entity_type: "tenant_module_record", entity_id: entityId });
}
