import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppWindow } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { requirePlatformPermission } from "@/lib/auth/authorization";
import { Status } from "@/components/ui/table";
import { Surface } from "@/components/ui/primitives";

export default async function SystemDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await requirePlatformPermission("systems.view");
  if (!auth.access.user) redirect("/login");
  if (!auth.allowed) redirect("/dashboard");
  const db = createAdminClient();
  const [{ data: system }, { data: memberships }, { data: settings }, { data: modules }, { data: logs }] = await Promise.all([
    db.from("child_systems").select("id,name,slug,status,system_type,description,access_domain,created_at,client_id").eq("id", id).maybeSingle(),
    db.from("child_system_memberships").select("id,user_id,status,role").eq("system_id", id),
    db.from("system_settings").select("company_name,contact_email,primary_color,secondary_color,logo_url").eq("system_id", id).maybeSingle(),
    db.from("system_modules").select("module_key,enabled").eq("system_id", id),
    db.from("audit_logs").select("id,action,created_at").eq("system_id", id).order("created_at", { ascending: false }).limit(50),
  ]);
  if (!system) notFound();
  const [{ data: client }, { data: profiles }] = await Promise.all([
    db.from("clients").select("company_name").eq("id", system.client_id).maybeSingle(),
    db.from("profiles").select("id,full_name").in("id", (memberships || []).map((membership) => membership.user_id)),
  ]);
  const names = new Map((profiles || []).map((profile) => [profile.id, profile.full_name]));
  const formatDate = (value: string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(value));
  return <main className="min-h-screen bg-background px-4 py-6 sm:px-8 lg:px-10"><div className="mx-auto max-w-[1440px] space-y-6"><Link href="/admin/systems" className="text-sm font-semibold text-brand">← Sistemas</Link><header className="flex flex-wrap items-center gap-4"><span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand"><AppWindow/></span><div className="mr-auto"><h1 className="text-2xl font-semibold text-foreground">{system.name}</h1><p className="mt-1 text-sm text-muted">{client?.company_name || "Cliente"} · /{system.slug}</p></div><Status value={system.status}/><Link href={`/admin/systems/${id}/settings`} className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold">Configurações</Link><Link href={`/admin/systems/${id}/modules`} className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white">Módulos</Link></header><div className="grid gap-4 xl:grid-cols-2"><Surface className="p-5"><h2 className="font-semibold text-foreground">Visão geral</h2><dl className="mt-4 grid gap-4 sm:grid-cols-2">{[["Cliente",client?.company_name],["Identificador",system.slug],["Tipo",system.system_type],["Domínio",system.access_domain],["Criado em",formatDate(system.created_at)],["Descrição",system.description],["Nome de exibição",settings?.company_name],["E-mail de contato",settings?.contact_email],["Cor principal",settings?.primary_color],["Cor secundária",settings?.secondary_color]].map(([label,value])=><div key={label}><dt className="text-xs text-muted">{label}</dt><dd className="mt-1 text-sm text-foreground">{value||"—"}</dd></div>)}</dl></Surface><Surface className="p-5"><h2 className="font-semibold text-foreground">Usuários vinculados ({memberships?.length||0})</h2>{memberships?.length?<ul className="mt-3 divide-y divide-border">{memberships.map((membership)=><li key={membership.id} className="flex justify-between py-3 text-sm"><span>{names.get(membership.user_id)||"Usuário"} · {membership.role}</span><Status value={membership.status}/></li>)}</ul>:<p className="mt-3 text-sm text-muted">Nenhum usuário vinculado.</p>}</Surface><Surface className="p-5"><h2 className="font-semibold text-foreground">Módulos configurados</h2>{modules?.length?<ul className="mt-3 space-y-2">{modules.map((module)=><li key={module.module_key} className="flex justify-between text-sm"><span>{module.module_key}</span><Status value={module.enabled?"active":"inactive"}/></li>)}</ul>:<p className="mt-3 text-sm text-muted">Nenhum módulo configurado.</p>}</Surface><Surface className="p-5"><h2 className="font-semibold text-foreground">Histórico administrativo</h2>{logs?.length?<ul className="mt-3 divide-y divide-border">{logs.map((log)=><li key={log.id} className="flex justify-between gap-4 py-3 text-sm"><span>{log.action}</span><time className="text-muted">{formatDate(log.created_at)}</time></li>)}</ul>:<p className="mt-3 text-sm text-muted">Nenhuma atividade registrada.</p>}</Surface></div></div></main>;
}
