"use client";
import { useTable, Status } from "@/components/ui/table";

import { useEffect, useState } from "react";

type Client = {
  id: string;
  company_name: string;
  responsible_name: string;
  email: string;
  phone: string | null;
  status: "active" | "archived";
  created_at: string;
};

export function ClientsManager() {
  const [clients, setClients] = useState<Client[]>([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    company_name: "",
    responsible_name: "",
    email: "",
    phone: "",
    document: "",
    address: "",
    notes: "",
  });
  const load = async (q = query) => {
    setLoading(true);
    const response = await fetch(
      `/api/admin/clients?q=${encodeURIComponent(q)}`,
      { cache: "no-store" },
    );
    const data = await response.json();
    if (!response.ok)
      setMessage(data.error || "Não foi possível carregar os clientes.");
    else {
      setClients(data.clients);
      setMessage("");
    }
    setLoading(false);
  };
  useEffect(() => {
    let active = true;
    const request = async () => {
      const response = await fetch("/api/admin/clients?q=", {
        cache: "no-store",
      });
      const data = await response.json();
      if (!active) return;
      if (!response.ok)
        setMessage(data.error || "Não foi possível carregar os clientes.");
      else setClients(data.clients);
      setLoading(false);
    };
    void request();
    return () => {
      active = false;
    };
  }, []);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const response = await fetch("/api/admin/clients", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    if (!response.ok)
      setMessage(data.error || "Não foi possível cadastrar o cliente.");
    else {
      setForm({
        company_name: "",
        responsible_name: "",
        email: "",
        phone: "",
        document: "",
        address: "",
        notes: "",
      });
      await load();
    }
    setSaving(false);
  };
  const table = useTable(clients, false);
  return (
    <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
      <form
        onSubmit={submit}
        className="rounded-2xl border border-border bg-surface p-6 shadow-card"
      >
        <h2 className="text-lg font-semibold text-foreground">Novo cliente</h2>
        <div className="mt-5 space-y-3">
          {[
            ["company_name", "Nome da empresa"],
            ["responsible_name", "Responsável"],
            ["email", "E-mail"],
            ["phone", "Telefone"],
            ["document", "CPF/CNPJ"],
            ["address", "Endereço"],
          ].map(([key, label]) => (
            <label className="block" key={key}>
              {label}
              <input
                required={
                  key === "company_name" ||
                  key === "responsible_name" ||
                  key === "email"
                }
                value={form[key as keyof typeof form]}
                onChange={(event) =>
                  setForm({ ...form, [key]: event.target.value })
                }
                placeholder={label}
                className="w-full rounded-xl border border-border px-3.5 py-3 text-sm outline-none focus:border-brand"
              />
            </label>
          ))}
          <label className="block">
            Observações
            <textarea
              value={form.notes}
              onChange={(event) =>
                setForm({ ...form, notes: event.target.value })
              }
              aria-label="Observações"
              placeholder="Observações"
              className="min-h-24 w-full rounded-xl border border-border px-3.5 py-3 text-sm outline-none focus:border-brand"
            />
          </label>
        </div>
        <button
          disabled={saving}
          className="mt-5 w-full rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? "Salvando..." : "Cadastrar cliente"}
        </button>
      </form>
      <section>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void load();
          }}
          className="mb-4 flex gap-3"
        >
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Pesquisar clientes"
            placeholder="Pesquisar clientes"
            className="w-full rounded-xl border border-border px-4 py-3 text-sm outline-none focus:border-brand"
          />
          <button className="rounded-xl bg-brand px-5 text-sm font-semibold text-white">
            Buscar
          </button>
        </form>
        {message ? (
          <p
            role="status"
            className="mb-4 rounded-lg bg-error-bg px-3 py-2.5 text-sm text-danger"
          >
            {message}
          </p>
        ) : null}
        {table.controls}
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="min-w-full divide-y divide-border text-left text-sm">
            <thead className="bg-background text-xs uppercase text-muted">
              <tr>
                <th className="px-5 py-4">Empresa</th>
                <th className="px-5 py-4">Responsável</th>
                <th className="px-5 py-4">Contato</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Cadastro</th>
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
                    Nenhum cliente cadastrado.
                  </td>
                </tr>
              ) : (
                table.visible.map((client) => (
                  <tr key={client.id}>
                    <td className="px-5 py-4 font-medium text-foreground">
                      {client.company_name}
                      <p className="mt-1 text-xs text-muted">{client.email}</p>
                    </td>
                    <td className="px-5 py-4 text-dim">
                      {client.responsible_name}
                    </td>
                    <td className="px-5 py-4 text-dim">
                      {client.phone || "—"}
                    </td>
                    <td className="px-5 py-4">
                      <Status value={client.status} />
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {new Date(client.created_at).toLocaleDateString("pt-BR")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
