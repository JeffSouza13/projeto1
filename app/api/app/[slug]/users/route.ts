import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentAccess, isPlatformManager } from "@/lib/auth/authorization";

const inviteSchema = z.object({ full_name: z.string().trim().min(3), email: z.string().trim().email(), role: z.enum(["admin", "member"]).default("member") });
const updateSchema = z.object({ user_id: z.string().uuid(), role: z.enum(["admin", "member"]).optional(), status: z.enum(["active", "inactive"]).optional() });

async function getContext(slug: string) {
  const access = await getCurrentAccess();
  if (!access.user || !access.profile || access.profile.status !== "active") return { access, system: null, allowed: false };
  const admin = createAdminClient();
  const { data: system } = await admin.from("child_systems").select("id, client_id, name, status").eq("slug", slug).maybeSingle();
  if (!system) return { access, system: null, allowed: false };
  if (isPlatformManager(access.profile)) return { access, system, allowed: true };
  if (system.status !== "active") return { access, system, allowed: false };
  const { data: membership } = await admin.from("child_system_memberships").select("role, status").eq("system_id", system.id).eq("user_id", access.user.id).maybeSingle();
  return { access, system, allowed: membership?.role === "admin" && membership.status === "active" };
}

export async function GET(_request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await getContext(slug);
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const admin = createAdminClient();
  const [{ data: memberships, error }, { data: users }] = await Promise.all([
    admin.from("child_system_memberships").select("user_id, role, status, created_at").eq("system_id", auth.system.id).order("created_at", { ascending: true }),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);
  if (error) return NextResponse.json({ error: "Não foi possível consultar os usuários." }, { status: 500 });
  const emails = new Map((users?.users || []).map((user) => [user.id, user.email || ""]));
  return NextResponse.json({ users: (memberships || []).map((member) => ({ ...member, email: emails.get(member.user_id) || "" })), system: auth.system });
}

export async function POST(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await getContext(slug);
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const parsed = inviteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const admin = createAdminClient();
  const { data: users } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  let user = users?.users.find((item) => item.email?.toLowerCase() === parsed.data.email.toLowerCase()); let invited = false;
  if (!user) {
    const invitation = await admin.auth.admin.inviteUserByEmail(parsed.data.email, { data: { full_name: parsed.data.full_name } });
    if (invitation.error || !invitation.data.user) return NextResponse.json({ error: "Não foi possível enviar o convite." }, { status: 400 });
    user = invitation.data.user; invited = true;
  }
  const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile && profile.role !== "user") return NextResponse.json({ error: "Usuários da plataforma não podem ser adicionados como usuários do cliente." }, { status: 400 });
  const { data: membership, error } = await admin.from("child_system_memberships").upsert({ system_id: auth.system.id, user_id: user.id, role: parsed.data.role, status: "active" }, { onConflict: "system_id,user_id" }).select().single();
  if (error) return NextResponse.json({ error: "Não foi possível vincular o usuário." }, { status: 500 });
  await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: auth.system.client_id, system_id: auth.system.id, action: "tenant.member_created", entity_type: "child_system_membership", entity_id: membership.id, metadata: { email: parsed.data.email, role: parsed.data.role } });
  return NextResponse.json({ membership, invited }, { status: 201 });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await getContext(slug);
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  if (parsed.data.user_id === auth.access.user.id) return NextResponse.json({ error: "Você não pode alterar seu próprio vínculo." }, { status: 403 });
  const changes = { ...(parsed.data.role ? { role: parsed.data.role } : {}), ...(parsed.data.status ? { status: parsed.data.status } : {}) };
  const admin = createAdminClient();
  const { data, error } = await admin.from("child_system_memberships").update(changes).eq("system_id", auth.system.id).eq("user_id", parsed.data.user_id).select().single();
  if (error) return NextResponse.json({ error: "Não foi possível atualizar o usuário." }, { status: 500 });
  await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: auth.system.client_id, system_id: auth.system.id, action: "tenant.member_updated", entity_type: "child_system_membership", entity_id: data.id, metadata: changes });
  return NextResponse.json({ membership: data });
}
