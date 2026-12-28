import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { requirePlatformPermission } from "@/lib/auth/authorization";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("invite"), full_name: z.string().trim().min(3), email: z.string().trim().email() }),
  z.object({ action: z.literal("status"), user_id: z.string().uuid(), status: z.enum(["active", "inactive"]) }),
  z.object({ action: z.literal("permission"), user_id: z.string().uuid(), permission_key: z.string().min(3), enabled: z.boolean() }),
]);

async function requireStaffManager() {
  const auth = await requirePlatformPermission("staff.manage");
  if (!auth.access.user) return { ...auth, response: NextResponse.json({ error: "Não autenticado." }, { status: 401 }) };
  if (!auth.allowed) return { ...auth, response: NextResponse.json({ error: "Você não possui permissão para gerenciar funcionários." }, { status: 403 }) };
  return auth;
}

export async function GET() {
  const auth = await requireStaffManager();
  if ("response" in auth && auth.response) return auth.response;
  const admin = createAdminClient();
  const [{ data: profiles, error: profilesError }, { data: users, error: usersError }, { data: permissions, error: permissionsError }, { data: assignments, error: assignmentsError }] = await Promise.all([
    admin.from("profiles").select("id, full_name, status, created_at, updated_at").eq("role", "platform_staff").order("created_at", { ascending: false }),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    admin.from("platform_permissions").select("id, key, name, description").order("key"),
    admin.from("platform_member_permissions").select("user_id, permission_id"),
  ]);
  if (profilesError || usersError || permissionsError || assignmentsError) return NextResponse.json({ error: "Não foi possível carregar os funcionários." }, { status: 500 });
  const emails = new Map(users.users.map((user) => [user.id, user.email || ""]));
  return NextResponse.json({ staff: (profiles || []).map((profile) => ({ ...profile, email: emails.get(profile.id) || "" })), permissions: permissions || [], assignments: assignments || [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireStaffManager();
  if ("response" in auth && auth.response) return auth.response;
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const admin = createAdminClient();

  if (parsed.data.action === "invite") {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, { data: { full_name: parsed.data.full_name } });
    if (error || !data.user) return NextResponse.json({ error: error?.message?.toLowerCase().includes("already") ? "Este e-mail já possui uma conta." : "Não foi possível enviar o convite." }, { status: 400 });
    const { error: profileError } = await admin.from("profiles").update({ role: "platform_staff", status: "active", full_name: parsed.data.full_name }).eq("id", data.user.id);
    if (profileError) return NextResponse.json({ error: "Convite enviado, mas não foi possível configurar o funcionário." }, { status: 500 });
    await admin.from("audit_logs").insert({ actor_user_id: auth.access.user?.id, action: "staff.invited", entity_type: "profile", entity_id: data.user.id, metadata: { email: parsed.data.email } });
    return NextResponse.json({ success: true }, { status: 201 });
  }

  if (parsed.data.user_id === auth.access.user?.id) return NextResponse.json({ error: "Você não pode alterar sua própria conta nesta área." }, { status: 403 });
  const { data: target } = await admin.from("profiles").select("id, role").eq("id", parsed.data.user_id).maybeSingle();
  if (!target || target.role !== "platform_staff") return NextResponse.json({ error: "Funcionário inválido." }, { status: 404 });

  if (parsed.data.action === "status") {
    const { error } = await admin.auth.admin.updateUserById(parsed.data.user_id, { ban_duration: parsed.data.status === "inactive" ? "876000h" : "none" });
    if (error) return NextResponse.json({ error: "Não foi possível atualizar o acesso." }, { status: 500 });
    const { error: profileError } = await admin.from("profiles").update({ status: parsed.data.status }).eq("id", parsed.data.user_id);
    if (profileError) return NextResponse.json({ error: "Não foi possível atualizar o status." }, { status: 500 });
    await admin.from("audit_logs").insert({ actor_user_id: auth.access.user?.id, action: "staff.status_updated", entity_type: "profile", entity_id: parsed.data.user_id, metadata: { status: parsed.data.status } });
    return NextResponse.json({ success: true });
  }

  const { data: permission } = await admin.from("platform_permissions").select("id").eq("key", parsed.data.permission_key).maybeSingle();
  if (!permission) return NextResponse.json({ error: "Permissão inválida." }, { status: 400 });
  if (parsed.data.enabled) {
    const { error } = await admin.from("platform_member_permissions").upsert({ user_id: parsed.data.user_id, permission_id: permission.id }, { onConflict: "user_id,permission_id" });
    if (error) return NextResponse.json({ error: "Não foi possível atribuir a permissão." }, { status: 500 });
  } else {
    const { error } = await admin.from("platform_member_permissions").delete().eq("user_id", parsed.data.user_id).eq("permission_id", permission.id);
    if (error) return NextResponse.json({ error: "Não foi possível remover a permissão." }, { status: 500 });
  }
  await admin.from("audit_logs").insert({ actor_user_id: auth.access.user?.id, action: parsed.data.enabled ? "staff.permission_granted" : "staff.permission_revoked", entity_type: "profile", entity_id: parsed.data.user_id, metadata: { permission: parsed.data.permission_key } });
  return NextResponse.json({ success: true });
}
