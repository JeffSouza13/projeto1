import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { requirePlatformPermission } from "@/lib/auth/authorization";
import { clientSchema } from "@/schemas/platform";

const idSchema = z.object({ id: z.string().uuid() });

export async function GET(request: NextRequest) {
  const auth = await requirePlatformPermission("clients.view");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const query = request.nextUrl.searchParams.get("q")?.trim() || "";
  const admin = createAdminClient();
  let builder = admin.from("clients").select("id, company_name, trade_name, responsible_name, email, phone, whatsapp, document, address, person_type, segment, postal_code, street, address_number, complement, district, city, state, notes, status, created_at, updated_at, child_systems(count)").order("created_at", { ascending: false });
  if (query) builder = builder.or(`company_name.ilike.%${query}%,responsible_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%,document.ilike.%${query}%`);
  const { data, error } = await builder;
  if (error) return NextResponse.json({ error: "Não foi possível consultar os clientes." }, { status: 500 });
  return NextResponse.json({ clients: data || [] });
}

export async function POST(request: NextRequest) {
  const auth = await requirePlatformPermission("clients.create");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Você não possui permissão para cadastrar clientes." }, { status: 403 });
  const parsed = clientSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const admin = createAdminClient();
  const { data, error } = await admin.from("clients").insert(parsed.data).select().single();
  if (error) return NextResponse.json({ error: "Não foi possível cadastrar o cliente." }, { status: 500 });
  await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: data.id, action: "client.created", entity_type: "client", entity_id: data.id });
  return NextResponse.json({ client: data }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requirePlatformPermission("clients.update");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Você não possui permissão para editar clientes." }, { status: 403 });
  const parsed = clientSchema.partial().and(idSchema).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const { id, ...changes } = parsed.data;
  const admin = createAdminClient();
  const { data, error } = await admin.from("clients").update(changes).eq("id", id).select().single();
  if (error) return NextResponse.json({ error: "Não foi possível atualizar o cliente." }, { status: 500 });
  await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: id, action: "client.updated", entity_type: "client", entity_id: id });
  return NextResponse.json({ client: data });
}
