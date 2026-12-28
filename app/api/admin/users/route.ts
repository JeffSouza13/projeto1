import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentAccess } from "@/lib/auth/authorization";

const userUpdateSchema = z.object({
  id: z.string().uuid(),
  full_name: z.string().trim().min(3).optional(),
  role: z.enum(["owner", "platform_staff", "user"]).optional(),
  status: z.enum(["active", "inactive"]).optional(),
}).refine((value) => value.full_name !== undefined || value.role !== undefined || value.status !== undefined, { message: "Nenhuma alteração informada." });

async function requireAdmin() {
  const access = await getCurrentAccess();
  if (!access.user) return { response: NextResponse.json({ error: "Não autenticado." }, { status: 401 }) };
  if (!access.profile || access.profile.status !== "active" || !["owner", "platform_staff"].includes(access.profile.role)) return { response: NextResponse.json({ error: "Acesso negado." }, { status: 403 }) };
  return { access };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(); if (auth.response) return auth.response;
  const query = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() || "";
  const admin = createAdminClient();
  const [{ data: profiles, error: profilesError }, { data: users, error: usersError }] = await Promise.all([
    admin.from("profiles").select("id, full_name, role, status, created_at, updated_at").order("created_at", { ascending: false }),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);
  if (profilesError || usersError) return NextResponse.json({ error: "Não foi possível consultar os usuários." }, { status: 500 });
  const emails = new Map(users.users.map((user) => [user.id, user.email || ""]));
  const result = profiles.filter((profile) => !query || profile.full_name.toLowerCase().includes(query) || (emails.get(profile.id) || "").toLowerCase().includes(query)).map((profile) => ({ ...profile, email: emails.get(profile.id) || "" }));
  return NextResponse.json({ users: result });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(); if (auth.response) return auth.response;
  const parsed = userUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados de alteração inválidos." }, { status: 400 });
  const { id, ...changes } = parsed.data;
  if (id === auth.access.user.id && (changes.role !== undefined || changes.status !== undefined)) return NextResponse.json({ error: "Você não pode alterar sua própria função ou status." }, { status: 403 });
  if (auth.access.profile.role !== "owner" && changes.role === "owner") return NextResponse.json({ error: "Somente o proprietário pode atribuir a função owner." }, { status: 403 });
  const admin = createAdminClient();
  if (changes.status) {
    const { error } = await admin.auth.admin.updateUserById(id, { ban_duration: changes.status === "inactive" ? "876000h" : "none" });
    if (error) return NextResponse.json({ error: "Não foi possível atualizar o status da conta." }, { status: 500 });
  }
  const { data, error } = await admin.from("profiles").update(changes).eq("id", id).select("id, full_name, role, status, created_at, updated_at").single();
  if (error) return NextResponse.json({ error: "Não foi possível atualizar o perfil." }, { status: 500 });
  return NextResponse.json({ user: data });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(); if (auth.response) return auth.response;
  const parsed = z.object({ id: z.string().uuid() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Usuário inválido." }, { status: 400 });
  if (parsed.data.id === auth.access.user.id) return NextResponse.json({ error: "Você não pode excluir sua própria conta nesta área." }, { status: 403 });
  const admin = createAdminClient();
  await admin.auth.admin.signOut(parsed.data.id, "global");
  const { error } = await admin.auth.admin.deleteUser(parsed.data.id, false);
  if (error) return NextResponse.json({ error: "Não foi possível excluir o usuário." }, { status: 500 });
  return new NextResponse(null, { status: 204 });
}
