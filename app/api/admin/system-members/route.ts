import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { requirePlatformPermission } from "@/lib/auth/authorization";

const memberSchema = z.object({ system_id: z.string().uuid(), full_name: z.string().trim().min(3), email: z.string().trim().email(), role: z.enum(["admin", "member"]).default("admin") });

export async function POST(request: NextRequest) {
  const auth = await requirePlatformPermission("systems.update");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Você não possui permissão para gerenciar usuários dos sistemas." }, { status: 403 });
  const parsed = memberSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const admin = createAdminClient();
  const { data: system } = await admin.from("child_systems").select("id, client_id, name, status").eq("id", parsed.data.system_id).maybeSingle();
  if (!system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  if (system.status === "archived") return NextResponse.json({ error: "Não é possível adicionar usuários a um sistema arquivado." }, { status: 400 });
  const { data: users } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  let user = users?.users.find((item) => item.email?.toLowerCase() === parsed.data.email.toLowerCase());
  let invited = false;
  if (!user) {
    const invitation = await admin.auth.admin.inviteUserByEmail(parsed.data.email, { data: { full_name: parsed.data.full_name } });
    if (invitation.error || !invitation.data.user) return NextResponse.json({ error: "Não foi possível enviar o convite do administrador." }, { status: 400 });
    user = invitation.data.user;
    invited = true;
  }
  const { data: profile } = await admin.from("profiles").select("id, role").eq("id", user.id).maybeSingle();
  if (profile && profile.role !== "user") return NextResponse.json({ error: "Usuários da plataforma não podem ser convertidos em administradores de cliente." }, { status: 400 });
  const { data: membership, error } = await admin.from("child_system_memberships").upsert({ system_id: system.id, user_id: user.id, role: parsed.data.role, status: "active" }, { onConflict: "system_id,user_id" }).select().single();
  if (error) return NextResponse.json({ error: "Não foi possível vincular o usuário ao sistema." }, { status: 500 });
  await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: system.client_id, system_id: system.id, action: "system.member_created", entity_type: "child_system_membership", entity_id: membership.id, metadata: { email: parsed.data.email, role: parsed.data.role } });
  return NextResponse.json({ membership, invited }, { status: 201 });
}
