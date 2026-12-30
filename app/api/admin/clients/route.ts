import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { requirePlatformPermission } from "@/lib/auth/authorization";
import { clientProvisionSchema, clientSchema } from "@/schemas/platform";

const idSchema = z.object({ id: z.string().uuid() });

export async function GET(request: NextRequest) {
  const auth = await requirePlatformPermission("clients.view");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const query = request.nextUrl.searchParams.get("q")?.trim() || "";
  const admin = createAdminClient();
  let builder = admin.from("clients").select("id, account_user_id, company_name, trade_name, responsible_name, email, phone, whatsapp, document, address, person_type, segment, postal_code, street, address_number, complement, district, city, state, notes, status, created_at, updated_at, child_systems(count)").order("created_at", { ascending: false });
  if (query) builder = builder.or(`company_name.ilike.%${query}%,responsible_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%,document.ilike.%${query}%`);
  const { data, error } = await builder;
  if (error) return NextResponse.json({ error: "Não foi possível consultar os clientes." }, { status: 500 });
  return NextResponse.json({ clients: data || [] });
}

export async function POST(request: NextRequest) {
  const auth = await requirePlatformPermission("clients.create");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Você não possui permissão para cadastrar clientes." }, { status: 403 });
  const parsed = clientProvisionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const admin = createAdminClient();
  const { password, confirm_password, ...client } = parsed.data;
  void confirm_password;
  const { data: authUser, error: authError } = await admin.auth.admin.createUser({ email: client.email, password, email_confirm: true, user_metadata: { full_name: client.responsible_name } });
  if (authError || !authUser.user) return NextResponse.json({ error: authError?.message.toLowerCase().includes("already") ? "Já existe uma conta com este e-mail. Não criei usuário duplicado." : "Não foi possível criar a conta de acesso." }, { status: 409 });
  const { data, error } = await admin.rpc("provision_client_account", { payload: client, account_id: authUser.user.id, actor: auth.access.user.id });
  if (error) { await admin.auth.admin.deleteUser(authUser.user.id); return NextResponse.json({ error: "Cadastro cancelado. Nenhum cliente ou conta órfã foi mantido." }, { status: 500 }); }
  if (error) return NextResponse.json({ error: "Não foi possível cadastrar o cliente." }, { status: 500 });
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

export async function DELETE(request: NextRequest) {
  const auth = await requirePlatformPermission("clients.delete");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed || auth.access.profile?.role !== "owner") return NextResponse.json({ error: "Somente o proprietário pode excluir clientes." }, { status: 403 });
  const parsed = z.object({ id: z.string().uuid(), confirm_name: z.string().trim().min(1) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Confirme a exclusão informando o cliente." }, { status: 400 });
  const admin = createAdminClient();
  const { data: client, error: lookupError } = await admin.from("clients").select("id,company_name,account_user_id").eq("id", parsed.data.id).maybeSingle();
  if (lookupError || !client) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
  if (parsed.data.confirm_name !== client.company_name) return NextResponse.json({ error: "O nome digitado não corresponde ao cliente." }, { status: 400 });
  const { count, error: countError } = await admin.from("child_systems").select("id", { count: "exact", head: true }).eq("client_id", client.id);
  if (countError) return NextResponse.json({ error: "Não foi possível verificar as dependências do cliente." }, { status: 500 });
  if (count) return NextResponse.json({ error: `Este cliente ainda possui ${count} sistema(s). Exclua ou transfira os sistemas antes de excluir o cliente.` }, { status: 409 });
  const { data: audit, error: auditError } = await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: client.id, action: "client.deleted", entity_type: "client", entity_id: client.id, metadata: { company_name: client.company_name, account_preserved: Boolean(client.account_user_id) } }).select("id").single();
  if (auditError) return NextResponse.json({ error: "Não foi possível registrar a auditoria da exclusão." }, { status: 500 });
  const { error: deleteError } = await admin.from("clients").delete().eq("id", client.id);
  if (deleteError) { await admin.from("audit_logs").delete().eq("id", audit.id); return NextResponse.json({ error: "Não foi possível excluir o cliente. Verifique se há registros dependentes." }, { status: 409 }); }
  return NextResponse.json({ message: "Cliente excluído. A conta global do Supabase Auth foi preservada." });
}

