import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getTenantModuleAccess } from "@/lib/auth/tenant-module-access";
import { createAdminClient } from "@/lib/supabase/admin";

const inviteSchema = z.object({ full_name: z.string().trim().min(3), email: z.string().trim().email(), role: z.enum(["admin", "member"]).default("member") });
const updateSchema = z.object({ user_id: z.string().uuid(), role: z.enum(["admin", "member"]).optional(), status: z.enum(["active", "inactive"]).optional(), permission_keys: z.array(z.string().regex(/^[a-z0-9_]+\.[a-z0-9_]+$/)).optional() });

async function getContext(slug: string, requiredPermission: "users.view" | "users.manage") {
  return getTenantModuleAccess(slug, "users", requiredPermission === "users.manage" ? "manage" : "view");
}

export async function GET(_request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const slug = (await context.params).slug;
  const auth = await getContext(slug, "users.view");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const canManage = (await getContext(slug, "users.manage")).allowed;
  const admin = createAdminClient();
  const [{ data: memberships, error }, { data: users, error: usersError }, { data: permissions, error: permissionsError }] = await Promise.all([
    admin.from("child_system_memberships").select("user_id, role, status, created_at").eq("system_id", auth.system.id).order("created_at", { ascending: true }),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    admin.from("system_permissions").select("id, key, name, description").order("key"),
  ]);
  if (error || usersError || permissionsError) return NextResponse.json({ error: "Não foi possível consultar os usuários." }, { status: 500 });
  const emails = new Map((users?.users || []).map((user) => [user.id, user.email || ""]));
  const { data: assignments, error: assignmentsError } = await admin.from("system_member_permissions").select("user_id, permission_id").eq("system_id", auth.system.id);
  if (assignmentsError) return NextResponse.json({ error: "Não foi possível consultar as permissões." }, { status: 500 });
  const keys = new Map(permissions.map(({ id, key }) => [id, key]));
  const assigned = new Map<string, string[]>();
  for (const assignment of assignments || []) {
    const key = keys.get(assignment.permission_id);
    if (key) assigned.set(assignment.user_id, [...(assigned.get(assignment.user_id) || []), key]);
  }
  return NextResponse.json({
    can_manage: canManage,
    users: memberships.map((member) => ({
      ...member,
      email: emails.get(member.user_id) || "",
      permission_keys: assigned.get(member.user_id) || [],
    })),
    permissions: permissions.map(({ key, name, description }) => ({ key, name, description })),
    system: auth.system,
  });
}

export async function POST(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const auth = await getContext((await context.params).slug, "users.manage");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const parsed = inviteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const admin = createAdminClient();
  const { data: users } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  let user = users?.users.find((item) => item.email?.toLowerCase() === parsed.data.email.toLowerCase()); let invited = false;
  if (!user) { const invitation = await admin.auth.admin.inviteUserByEmail(parsed.data.email, { data: { full_name: parsed.data.full_name } }); if (invitation.error || !invitation.data.user) return NextResponse.json({ error: "Não foi possível enviar o convite." }, { status: 400 }); user = invitation.data.user; invited = true; }
  const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile && profile.role !== "user") return NextResponse.json({ error: "Usuários da plataforma não podem ser adicionados como usuários do cliente." }, { status: 400 });
  const { data: membership, error } = await admin.from("child_system_memberships").upsert({ system_id: auth.system.id, user_id: user.id, role: parsed.data.role, status: "active" }, { onConflict: "system_id,user_id" }).select().single();
  if (error) return NextResponse.json({ error: "Não foi possível vincular o usuário." }, { status: 500 });
  await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: auth.system.client_id, system_id: auth.system.id, action: "tenant.member_created", entity_type: "child_system_membership", entity_id: membership.id, metadata: { email: parsed.data.email, role: parsed.data.role } });
  return NextResponse.json({ membership, invited }, { status: 201 });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const auth = await getContext((await context.params).slug, "users.manage");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.system) return NextResponse.json({ error: "Sistema não encontrado." }, { status: 404 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  if (parsed.data.user_id === auth.access.user.id) return NextResponse.json({ error: "Você não pode alterar seu próprio vínculo." }, { status: 403 });
  const admin = createAdminClient();
  const changes = { ...(parsed.data.role ? { role: parsed.data.role } : {}), ...(parsed.data.status ? { status: parsed.data.status } : {}) };
  const { user_id, permission_keys } = parsed.data;
  const system_id = auth.system.id;
  const changeMembership = Boolean(changes.role || changes.status);
  if (!changeMembership && !permission_keys) {
    return NextResponse.json({ error: "Nenhuma alteração informada." }, { status: 400 });
  }
  const permissionError = () => NextResponse.json({ error: "Não foi possível atualizar as permissões." }, { status: 500 });
  const wanted = new Set<string>();
  if (permission_keys?.length) {
    const { data: catalog, error } = await admin.from("system_permissions").select("id, key").in("key", permission_keys);
    if (error) return permissionError();
    if (catalog.length !== new Set(permission_keys).size) {
      return NextResponse.json({ error: "Uma ou mais permissões são inválidas." }, { status: 400 });
    }
    for (const row of catalog) wanted.add(row.id);
  }

  // Ao mudar só as permissões, confirme o vínculo sem emitir um PATCH vazio.
  const memberships = admin.from("child_system_memberships");
  const membership = changeMembership
    ? memberships.update(changes).eq("system_id", system_id).eq("user_id", user_id).select()
    : memberships.select().eq("system_id", system_id).eq("user_id", user_id);
  const { data, error } = await membership.maybeSingle();
  if (error) return NextResponse.json({ error: "Não foi possível atualizar o usuário." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Usuário não vinculado a este sistema." }, { status: 404 });

  if (permission_keys) {
    const { data: current, error } = await admin.from("system_member_permissions")
      .select("permission_id").eq("system_id", system_id).eq("user_id", user_id);
    if (error) return permissionError();
    const existing = new Set(current.map((row) => row.permission_id));
    const remove = [...existing].filter((id) => !wanted.has(id));
    const add = [...wanted].filter((id) => !existing.has(id));
    if (remove.length) {
      const removed = await admin.from("system_member_permissions").delete()
        .eq("system_id", system_id).eq("user_id", user_id).in("permission_id", remove);
      if (removed.error) return permissionError();
    }
    if (add.length) {
      const inserted = await admin.from("system_member_permissions")
        .insert(add.map((permission_id) => ({ system_id, user_id, permission_id })));
      if (inserted.error) return permissionError();
    }
  }
  await admin.from("audit_logs").insert({ actor_user_id: auth.access.user.id, client_id: auth.system.client_id, system_id: auth.system.id, action: "tenant.member_updated", entity_type: "child_system_membership", entity_id: data.id, metadata: { ...changes, permission_keys: parsed.data.permission_keys } });
  return NextResponse.json({ membership: data });
}
