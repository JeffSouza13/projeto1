import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Building2 } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { requirePlatformPermission } from "@/lib/auth/authorization";
import { Status } from "@/components/ui/table";
import { Surface } from "@/components/ui/primitives";

export default async function ClientDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await requirePlatformPermission("clients.view");
  if (!auth.access.user) redirect("/login");
  if (!auth.allowed) redirect("/dashboard");
  const admin = createAdminClient();
  const [{ data: client }, { data: systems }, { data: logs }] = await Promise.all([
    admin.from("clients").select("*").eq("id", id).maybeSingle(),
    admin.from("child_systems").select("id,name,slug,status,system_type,created_at").eq("client_id", id).order("created_at", { ascending: false }),
    admin.from("audit_logs").select("id,action,created_at").eq("client_id", id).order("created_at", { ascending: false }).limit(50),
  ]);
  if (!client) notFound();
  const date = (value: string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(value));
  return <main className="min-h-screen bg-background px-4 py-6 sm:px-8 lg:px-10"><div className="mx-auto max-w-[1440px] space-y-6"><Link href="/admin/clients" className="text-sm font-semibold text-brand">← Clientes</Link><header className="flex flex-wrap items-center gap-4"><span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand"><Building2 /></span><div className="mr-auto"><h1 className="text-2xl font-semibold text-foreground">{client.company_name}</h1><p className="mt-1 text-sm text-muted">Cadastro em {date(client.created_at)}</p></div><Status value={client.status}/></header><div className="grid gap-4 xl:grid-cols-2"><Surface className="p-5"><h2 className="font-semibold text-foreground">Visão geral</h2><dl className="mt-4 grid gap-4 sm:grid-cols-2">{[["Nome fantasia",client.trade_name],["Responsável",client.responsible_name],["E-mail",client.email],["Telefone",client.phone],["WhatsApp",client.whatsapp],["Documento",client.document],["Segmento",client.segment],["Endereço",client.address],["Cidade",client.city],["Estado",client.state]].map(([label,value])=><div key={label}><dt className="text-xs text-muted">{label}</dt><dd className="mt-1 text-sm text-foreground">{value||"—"}</dd></div>)}</dl>{client.notes&&<p className="mt-5 border-t border-border pt-4 text-sm text-dim">{client.notes}</p>}</Surface><Surface className="p-5"><h2 className="font-semibold text-foreground">Sistemas vinculados ({systems?.length||0})</h2>{systems?.length?<ul className="mt-4 divide-y divide-border">{systems.map((system)=><li key={system.id} className="flex items-center justify-between gap-4 py-3"><Link href={`/admin/systems/${system.id}`} className="font-medium text-brand">{system.name}</Link><Status value={system.status}/></li>)}</ul>:<p className="mt-4 text-sm text-muted">Nenhum sistema vinculado.</p>}</Surface></div><Surface className="p-5"><h2 className="font-semibold text-foreground">Histórico administrativo</h2>{logs?.length?<ul className="mt-3 divide-y divide-border">{logs.map((log)=><li key={log.id} className="flex justify-between gap-4 py-3 text-sm"><span>{log.action}</span><time className="text-muted">{date(log.created_at)}</time></li>)}</ul>:<p className="mt-3 text-sm text-muted">Nenhuma atividade registrada.</p>}</Surface></div></main>;
}
