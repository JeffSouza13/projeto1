"use client";
import { useTable } from "@/components/ui/table";

import { useEffect, useState } from "react";

type AuditLog = {
  id: string;
  actor_name: string;
  client_name: string;
  system_name: string;
  action: string;
  entity_type: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export function AuditLogsTable() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const load = async (q = query, action = filter) => {
    setLoading(true);
    const response = await fetch(
      `/api/admin/audit-logs?q=${encodeURIComponent(q)}&action=${encodeURIComponent(action)}`,
      { cache: "no-store" },
    );
    const data = await response.json();
    if (!response.ok)
      setMessage(data.error || "Não foi possível carregar a auditoria.");
    else {
      setLogs(data.logs);
      setMessage("");
    }
    setLoading(false);
  };
  useEffect(() => {
    let active = true;
    const request = async () => {
      const response = await fetch("/api/admin/audit-logs", {
        cache: "no-store",
      });
      const data = await response.json();
      if (!active) return;
      if (!response.ok)
        setMessage(data.error || "Não foi possível carregar a auditoria.");
      else setLogs(data.logs);
      setLoading(false);
    };
    void request();
    return () => {
      active = false;
    };
  }, []);
  const table = useTable(logs, false);
  return (
    <section className="rounded-2xl border border-border bg-surface shadow-card">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void load();
        }}
        className="grid gap-3 border-b border-border p-5 sm:grid-cols-[1fr_220px_auto]"
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Pesquisar ação ou entidade"
          placeholder="Pesquisar ação ou entidade"
          className="rounded-xl border border-border px-3.5 py-3 text-sm outline-none focus:border-brand"
        />
        <input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filtrar ação exata"
          placeholder="Filtrar ação exata"
          className="rounded-xl border border-border px-3.5 py-3 text-sm outline-none focus:border-brand"
        />
        <button className="rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white">
          Pesquisar
        </button>
      </form>
      {message ? (
        <p
          role="status"
          className="m-5 rounded-lg bg-error-bg px-3 py-2.5 text-sm text-danger"
        >
          {message}
        </p>
      ) : null}
      {table.controls}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border text-left text-sm">
          <thead className="bg-background text-xs uppercase text-muted">
            <tr>
              <th className="px-5 py-4">Data</th>
              <th className="px-5 py-4">Responsável</th>
              <th className="px-5 py-4">Ação</th>
              <th className="px-5 py-4">Cliente</th>
              <th className="px-5 py-4">Sistema</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted">
                  Carregando...
                </td>
              </tr>
            ) : table.visible.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted">
                  Nenhum registro encontrado.
                </td>
              </tr>
            ) : (
              table.visible.map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap px-5 py-4 text-muted">
                    {new Date(log.created_at).toLocaleString("pt-BR")}
                  </td>
                  <td className="px-5 py-4 text-foreground">
                    {log.actor_name}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-foreground">{log.action}</p>
                    <p className="mt-1 text-xs text-muted">{log.entity_type}</p>
                  </td>
                  <td className="px-5 py-4 text-dim">{log.client_name}</td>
                  <td className="px-5 py-4 text-dim">{log.system_name}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
