import { NextRequest, NextResponse } from "next/server";
import { requirePlatformPermission } from "@/lib/auth/authorization";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const auth = await requirePlatformPermission("systems.view");
  if (!auth.access.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const search = request.nextUrl.searchParams.get("q")?.trim() || "";
  const action = request.nextUrl.searchParams.get("action")?.trim() || "";
  const admin = createAdminClient();
  let query = admin.from("audit_logs").select("id, actor_user_id, client_id, system_id, action, entity_type, entity_id, metadata, created_at").order("created_at", { ascending: false }).limit(100);
  if (action) query = query.eq("action", action);
  if (search) query = query.or(`action.ilike.%${search}%,entity_type.ilike.%${search}%`);
  const { data: logs, error } = await query;
  if (error) return NextResponse.json({ error: "Não foi possível consultar a auditoria." }, { status: 500 });
  const rows = logs || [];
  const userIds = rows.map((log) => log.actor_user_id).filter((id): id is string => Boolean(id));
  const clientIds = rows.map((log) => log.client_id).filter((id): id is string => Boolean(id));
  const systemIds = rows.map((log) => log.system_id).filter((id): id is string => Boolean(id));
  const [{ data: profiles }, { data: clients }, { data: systems }] = await Promise.all([
    userIds.length ? admin.from("profiles").select("id, full_name").in("id", userIds) : Promise.resolve({ data: [] }),
    clientIds.length ? admin.from("clients").select("id, company_name").in("id", clientIds) : Promise.resolve({ data: [] }),
    systemIds.length ? admin.from("child_systems").select("id, name").in("id", systemIds) : Promise.resolve({ data: [] }),
  ]);
  const names = new Map((profiles || []).map((profile) => [profile.id, profile.full_name]));
  const companies = new Map((clients || []).map((client) => [client.id, client.company_name]));
  const systemNames = new Map((systems || []).map((system) => [system.id, system.name]));
  return NextResponse.json({ logs: rows.map((log) => ({ ...log, actor_name: log.actor_user_id ? names.get(log.actor_user_id) || "Usuário removido" : "Sistema", client_name: log.client_id ? companies.get(log.client_id) || "—" : "—", system_name: log.system_id ? systemNames.get(log.system_id) || "—" : "—" })) });
}
