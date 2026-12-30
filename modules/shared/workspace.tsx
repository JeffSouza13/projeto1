"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Input, Surface } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/ui/primitives";

type ModuleKey = "clients" | "agenda" | "finance" | "reports";
type Row = { id: string; [key: string]: string | number | null };
type Field = { key: string; label: string; type?: "email" | "tel" | "datetime-local" | "date" | "number" | "select"; options?: Array<{ value: string; label: string }> };
const fields: Record<Exclude<ModuleKey, "reports">, Field[]> = {
  clients: [{ key: "full_name", label: "Nome completo" }, { key: "email", label: "E-mail", type: "email" }, { key: "phone", label: "Telefone", type: "tel" }, { key: "notes", label: "Observações" }],
  agenda: [{ key: "title", label: "Atendimento ou serviço" }, { key: "customer_name", label: "Cliente" }, { key: "starts_at", label: "Data e horário", type: "datetime-local" }, { key: "notes", label: "Observações" }],
  finance: [{ key: "description", label: "Descrição" }, { key: "direction", label: "Tipo", type: "select", options: [{ value: "income", label: "Receita" }, { value: "expense", label: "Despesa" }] }, { key: "amount", label: "Valor", type: "number" }, { key: "due_on", label: "Vencimento", type: "date" }, { key: "notes", label: "Observações" }],
};
const headings: Record<ModuleKey, { title: string; description: string }> = {
  clients: { title: "Clientes", description: "Cadastros pertencentes a este estabelecimento." },
  agenda: { title: "Agendamentos", description: "Agenda e atendimentos deste sistema." },
  finance: { title: "Financeiro", description: "Lançamentos financeiros deste ambiente." },
  reports: { title: "Relatórios", description: "Indicadores calculados com os dados reais deste sistema." },
};

export function ModuleWorkspace({ slug, module, canManage }: { slug: string; module: ModuleKey; canManage: boolean }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch(`/api/app/${slug}?module=${module}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível carregar os registros.");
      setRows((data.items || []) as Row[]);
      setSummary((data.summary || {}) as Record<string, number>);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao carregar o módulo."); }
    finally { setLoading(false); }
  }, [module, slug]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const payload: Record<string, string | number> = { ...values, module };
    if (module === "agenda" && values.starts_at) payload.starts_at = new Date(values.starts_at).toISOString();
    if (module === "finance") payload.amount = Number(values.amount);
    try {
      const response = await fetch(`/api/app/${slug}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível salvar.");
      setValues({}); setMessage("Registro salvo."); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao salvar."); }
    finally { setBusy(false); }
  }

  async function updateStatus(row: Row) {
    const status = String(row.status || "");
    const next = module === "clients" ? (status === "active" ? "inactive" : "active") : module === "agenda" ? (status === "scheduled" ? "completed" : "scheduled") : (status === "paid" ? "pending" : "paid");
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/app/${slug}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ module, id: row.id, status: next }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível atualizar o registro.");
      setMessage("Estado atualizado."); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao atualizar."); }
    finally { setBusy(false); }
  }

  const header = headings[module];
  const fieldList = module === "reports" ? [] : fields[module];
  return <main className="mx-auto max-w-6xl space-y-6 px-5 py-8 sm:px-8">
    <header><p className="eyebrow text-teal">Ambiente do cliente</p><h1>{header.title}</h1><p className="mt-2 text-sm text-muted">{header.description}</p></header>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {message && <p role="status" className="rounded-xl bg-brand-soft p-3 text-sm text-brand">{message}</p>}
    {module === "reports" ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Clientes ativos", "active_customers"], ["Agendamentos", "appointments"], ["Próximos agendamentos", "upcoming_appointments"], ["Lançamentos pendentes", "pending_finance_entries"]].filter(([, key]) => loading || Object.hasOwn(summary, key)).map(([label, key]) => <Surface key={key} className="p-5"><p className="text-sm text-muted">{label}</p><strong className="mt-3 block text-3xl tabular-nums text-foreground">{loading ? "—" : summary[key] ?? 0}</strong></Surface>)}</div> : <>
      {canManage && <Surface className="p-5"><h2 className="text-lg font-semibold">Novo registro</h2><form onSubmit={(event) => void create(event)} className="mt-4 grid gap-4 sm:grid-cols-2">{fieldList.map((field) => field.type === "select" ? <label key={field.key} className="block text-sm font-medium">{field.label}<select required value={values[field.key] || field.options?.[0]?.value || ""} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} className="mt-2 w-full rounded-xl border border-border bg-surface p-3">{field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label> : <Input key={field.key} label={field.label} type={field.type || "text"} required={!['email','tel','notes','customer_name'].includes(field.key)} min={field.type === "number" ? "0.01" : undefined} step={field.type === "number" ? "0.01" : undefined} value={values[field.key] || ""} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} />)}<div className="sm:col-span-2"><Button disabled={busy}>{busy ? "Salvando…" : "Salvar registro"}</Button></div></form></Surface>}
      <Surface className="overflow-hidden"><div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Registros</h2></div>{loading ? <p className="p-10 text-center text-sm text-muted">Carregando…</p> : rows.length === 0 ? <p className="p-10 text-center text-sm text-muted">Nenhum registro cadastrado neste sistema.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-background text-xs uppercase text-muted"><tr>{(module === "clients" ? ["Nome","E-mail","Telefone","Status"] : module === "agenda" ? ["Atendimento","Cliente","Data e horário","Status"] : ["Descrição","Tipo","Valor","Vencimento","Status"]).map((label) => <th key={label} className="px-4 py-3">{label}</th>)}{canManage && <th className="px-4 py-3">Ação</th>}</tr></thead><tbody className="divide-y divide-border">{rows.map((row) => <tr key={row.id}>{(module === "clients" ? [row.full_name,row.email,row.phone] : module === "agenda" ? [row.title,row.customer_name,formatDate(row.starts_at)] : [row.description,row.direction === "income" ? "Receita" : "Despesa",formatCurrency(row.amount),formatDate(row.due_on)]).map((value,index) => <td key={index} className="px-4 py-3">{value == null || value === "" ? "—" : String(value)}</td>)}<td className="px-4 py-3"><StatusBadge tone={row.status === "active" || row.status === "completed" || row.status === "paid" ? "success" : row.status === "canceled" || row.status === "inactive" ? "neutral" : "warning"}>{statusLabel(String(row.status || ""))}</StatusBadge></td>{canManage && <td className="px-4 py-3"><Button variant="secondary" disabled={busy || row.status === "canceled"} onClick={() => void updateStatus(row)}>{row.status === "active" || row.status === "completed" || row.status === "paid" ? "Reabrir" : module === "clients" ? "Ativar" : module === "agenda" ? "Concluir" : "Marcar pago"}</Button></td>}</tr>)}</tbody></table></div>}</Surface>
    </>}
  </main>;
}

function formatDate(value: string | number | null | undefined) { if (!value) return "—"; const date = new Date(value); return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date); }
function formatCurrency(value: string | number | null | undefined) { const amount = Number(value); return Number.isFinite(amount) ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(amount) : "—"; }
function statusLabel(status: string) { return ({ active: "Ativo", inactive: "Inativo", scheduled: "Agendado", completed: "Concluído", canceled: "Cancelado", pending: "Pendente", paid: "Pago" } as Record<string,string>)[status] || status; }
