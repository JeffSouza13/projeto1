"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Building2, Plus, Search, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Input, Surface } from "@/components/ui/primitives";
import { Status } from "@/components/ui/table";
import { clientSchema } from "@/schemas/platform";

type Client = z.infer<typeof clientSchema> & { id: string; status: "active" | "inactive" | "archived"; created_at: string; child_systems?: { count: number }[] };
type FormValues = z.infer<typeof clientSchema>;
const blank: FormValues = { company_name: "", responsible_name: "", email: "", phone: "", document: "", address: "", notes: "" };
const dateLabel = (value: string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(value));
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

export function ClientsManager() {
  const [clients, setClients] = useState<Client[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [saving, setSaving] = useState(false);
  const form = useForm<FormValues>({ resolver: zodResolver(clientSchema), defaultValues: blank });

  const load = useCallback(async (search = "") => {
    setLoading(true); setError("");
    try {
      const response = await fetch(`/api/admin/clients?q=${encodeURIComponent(search)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível carregar os clientes.");
      setClients(data.clients || []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao carregar clientes."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => { void load(""); }, 0); return () => window.clearTimeout(timer); }, [load]);
  const filtered = useMemo(() => clients.filter((client) => status === "all" || client.status === status), [clients, status]);
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const rows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const stats = [{ label: "Total de clientes", value: clients.length }, { label: "Ativos", value: clients.filter((client) => client.status === "active").length }, { label: "Inativos", value: clients.filter((client) => client.status === "inactive").length }, { label: "Novos neste mês", value: clients.filter((client) => new Date(client.created_at) >= monthStart).length }];
  function openCreate() { setEditing(null); form.reset(blank); setDrawer(true); }
  function openEdit(client: Client) { setEditing(client); form.reset({ company_name: client.company_name, responsible_name: client.responsible_name, email: client.email, phone: client.phone || "", document: client.document || "", address: client.address || "", notes: client.notes || "" }); setDrawer(true); }
  async function submit(values: FormValues) {
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/admin/clients", { method: editing ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(editing ? { ...values, id: editing.id } : values) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível salvar o cliente.");
      setDrawer(false); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao salvar cliente."); }
    finally { setSaving(false); }
  }
  function exportCsv() {
    const escape = (value: string) => `"${String(value).replaceAll('"', '""').replace(/^[=+@-]/, "'$&")}"`;
    const lines = [["Empresa", "Responsável", "E-mail", "Telefone", "Status", "Cadastro"], ...filtered.map((client) => [client.company_name, client.responsible_name, client.email, client.phone || "", client.status, dateLabel(client.created_at)])];
    const blob = new Blob(["\uFEFF" + lines.map((line) => line.map(escape).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "nucleo-clientes.csv"; anchor.click(); URL.revokeObjectURL(url);
  }

  return <section className="space-y-6">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm text-muted">Administração / Clientes</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Clientes</h1><p className="mt-2 text-sm text-muted">Gerencie e acompanhe os clientes da sua plataforma.</p></div><div className="flex gap-2"><Button variant="secondary" onClick={exportCsv}>Exportar</Button><Button onClick={openCreate}><Plus className="mr-2 size-4" />Novo cliente</Button></div></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map((item) => <Surface key={item.label} className="p-4"><p className="text-sm text-muted">{item.label}</p><p className="mt-2 text-2xl font-semibold text-foreground">{item.value}</p></Surface>)}</div>
    <Surface className="overflow-hidden"><div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row"><form className="relative min-w-0 flex-1" onSubmit={(event) => { event.preventDefault(); setPage(1); void load(); }}><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" /><input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Pesquisar clientes" placeholder="Empresa, responsável ou e-mail" className="w-full rounded-xl border border-border bg-surface py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand" /></form><select aria-label="Filtrar por status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="rounded-xl border border-border bg-surface px-3 py-2 text-sm"><option value="all">Todos os status</option><option value="active">Ativos</option><option value="archived">Arquivados</option></select><Button variant="secondary" onClick={() => { setQuery(""); setStatus("all"); setPage(1); void load(""); }}>Limpar</Button></div>
      {error && <p role="alert" className="m-4 rounded-xl bg-error-bg p-3 text-sm text-danger">{error}</p>}
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-background text-xs uppercase text-muted"><tr>{["Empresa", "Responsável", "Contato", "Sistemas", "Status", "Cadastro", "Ações"].map((label) => <th key={label} className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-border">{loading ? <tr><td colSpan={7} className="p-10 text-center text-muted">Carregando clientes…</td></tr> : rows.length ? rows.map((client) => <tr key={client.id} className="hover:bg-background/70"><td className="px-4 py-3"><Link href={`/admin/clients/${client.id}`} className="flex items-center gap-3 font-semibold text-foreground hover:text-brand"><span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-xs text-brand">{initials(client.company_name)}</span>{client.company_name}</Link><p className="ml-12 text-xs text-muted">{client.email}</p></td><td className="px-4 py-3 text-dim">{client.responsible_name}</td><td className="px-4 py-3 text-dim">{client.phone || "—"}</td><td className="px-4 py-3 text-muted">—</td><td className="px-4 py-3"><Status value={client.status} /></td><td className="px-4 py-3 text-muted">{dateLabel(client.created_at)}</td><td className="px-4 py-3"><Button variant="secondary" className="px-3 py-2" onClick={() => openEdit(client)}>Editar</Button></td></tr>) : <tr><td colSpan={7} className="p-12 text-center"><Building2 className="mx-auto size-8 text-muted" /><p className="mt-3 font-medium text-foreground">{clients.length ? "Nenhum resultado encontrado" : "Nenhum cliente cadastrado"}</p><p className="mt-1 text-sm text-muted">{clients.length ? "Ajuste a pesquisa ou os filtros." : "Cadastre o primeiro cliente para começar."}</p></td></tr>}</tbody></table></div>
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm text-muted"><span>{filtered.length} registros</span><div className="flex items-center gap-2"><Button variant="secondary" className="px-3 py-2" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Anterior</Button><span>{page} / {pageCount}</span><Button variant="secondary" className="px-3 py-2" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}>Próxima</Button></div></div>
    </Surface>
    {drawer && <div className="fixed inset-0 z-50 bg-slate-950/35" onMouseDown={(event) => { if (event.target === event.currentTarget) setDrawer(false); }}><aside role="dialog" aria-modal="true" aria-labelledby="client-drawer-title" className="ml-auto flex h-full w-full max-w-xl flex-col bg-surface shadow-2xl"><header className="flex items-start justify-between border-b border-border p-5"><div><h2 id="client-drawer-title" className="text-xl font-semibold text-foreground">{editing ? "Editar cliente" : "Novo cliente"}</h2><p className="mt-1 text-sm text-muted">Informações de contato e cadastro.</p></div><button aria-label="Fechar" onClick={() => setDrawer(false)} className="icon"><X /></button></header><form className="flex min-h-0 flex-1 flex-col" onSubmit={form.handleSubmit(submit)}><div className="flex-1 space-y-4 overflow-y-auto p-5"><h3 className="text-sm font-semibold text-foreground">Empresa e responsável</h3><Input label="Nome da empresa" {...form.register("company_name")} error={form.formState.errors.company_name?.message} /><Input label="Nome do responsável" {...form.register("responsible_name")} error={form.formState.errors.responsible_name?.message} /><Input label="E-mail" type="email" {...form.register("email")} error={form.formState.errors.email?.message} /><Input label="Telefone" {...form.register("phone")} /><Input label="CPF ou CNPJ" {...form.register("document")} /><Input label="Endereço" {...form.register("address")} /><label className="block text-sm font-medium text-foreground">Observações<textarea {...form.register("notes")} rows={3} className="mt-2 w-full rounded-xl border border-border bg-surface px-3.5 py-3 text-sm outline-none focus:border-brand" /></label>{error && <p role="alert" className="text-sm text-danger">{error}</p>}</div><footer className="flex justify-end gap-2 border-t border-border p-4"><Button type="button" variant="secondary" onClick={() => setDrawer(false)}>Cancelar</Button><Button disabled={saving}>{saving ? "Salvando…" : editing ? "Salvar alterações" : "Cadastrar cliente"}</Button></footer></form></aside></div>}
  </section>;
}
