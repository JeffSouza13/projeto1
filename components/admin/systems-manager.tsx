"use client";
import { useTable, Status } from "@/components/ui/table";

import Link from "next/link";
import { useEffect, useState } from "react";

type Client = { id: string; company_name: string };
type System = {
  id: string;
  name: string;
  slug: string;
  system_type: string;
  status: "active" | "suspended" | "implementing" | "archived";
  created_at: string;
  clients?: { company_name: string } | null;
};
const types = [
  { value: "physiotherapy", label: "Clínica de fisioterapia" },
  { value: "aesthetics", label: "Clínica de estética" },
  { value: "beauty_salon", label: "Salão de beleza" },
  { value: "commercial", label: "Sistema comercial" },
  { value: "custom", label: "Personalizado" },
];

export function SystemsManager() {
  const [systems, setSystems] = useState<System[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: "",
    client_id: "",
    system_type: "custom",
    slug: "",
    description: "",
  });
  const load = async () => {
    setLoading(true);
    const [systemsResponse, clientsResponse] = await Promise.all([
      fetch("/api/admin/systems", { cache: "no-store" }),
      fetch("/api/admin/clients?q=", { cache: "no-store" }),
    ]);
    const systemsData = await systemsResponse.json();
    const clientsData = await clientsResponse.json();
    if (!systemsResponse.ok || !clientsResponse.ok)
      setMessage(
        systemsData.error ||
          clientsData.error ||
          "Não foi possível carregar os dados.",
      );
    else {
      setSystems(systemsData.systems);
      setClients(clientsData.clients);
    }
    setLoading(false);
  };
  useEffect(() => {
    let active = true;
    const request = async () => {
      const [systemsResponse, clientsResponse] = await Promise.all([
        fetch("/api/admin/systems", { cache: "no-store" }),
        fetch("/api/admin/clients?q=", { cache: "no-store" }),
      ]);
      const systemsData = await systemsResponse.json();
      const clientsData = await clientsResponse.json();
      if (!active) return;
      if (!systemsResponse.ok || !clientsResponse.ok)
        setMessage(
          systemsData.error ||
            clientsData.error ||
            "Não foi possível carregar os dados.",
        );
      else {
        setSystems(systemsData.systems);
        setClients(clientsData.clients);
      }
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
    const response = await fetch("/api/admin/systems", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    if (!response.ok)
      setMessage(data.error || "Não foi possível criar o sistema.");
    else {
      setForm({
        name: "",
        client_id: "",
        system_type: "custom",
        slug: "",
        description: "",
      });
      await load();
    }
    setSaving(false);
  };
  const table = useTable(systems, true);
  return (
    <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
      <form
        onSubmit={submit}
        className="rounded-2xl border border-border bg-surface p-6 shadow-card"
      >
        <h2 className="text-lg font-semibold text-foreground">
          Novo Sistema Filho
        </h2>
        <div className="mt-5 space-y-3">
          <label className="block">
            Nome do sistema
            <input
              required
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              aria-label="Nome do sistema"
              placeholder="Nome do sistema"
              className="w-full rounded-xl border border-border px-3.5 py-3 text-sm outline-none focus:border-brand"
            />
          </label>
          <label className="block">
            identificador-unico
            <input
              required
              value={form.slug}
              onChange={(event) =>
                setForm({
                  ...form,
                  slug: event.target.value.toLowerCase().replace(/\s+/g, "-"),
                })
              }
              aria-label="identificador-unico"
              placeholder="identificador-unico"
              className="w-full rounded-xl border border-border px-3.5 py-3 text-sm outline-none focus:border-brand"
            />
          </label>
          <select
            aria-label="Cliente"
            required
            value={form.client_id}
            onChange={(event) =>
              setForm({ ...form, client_id: event.target.value })
            }
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-3 text-sm outline-none focus:border-brand"
          >
            <option value="">Selecione o cliente</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.company_name}
              </option>
            ))}
          </select>
          <select
            aria-label="Tipo de sistema"
            value={form.system_type}
            onChange={(event) =>
              setForm({ ...form, system_type: event.target.value })
            }
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-3 text-sm outline-none focus:border-brand"
          >
            {types.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          <label className="block">
            Descrição
            <textarea
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              aria-label="Descrição"
              placeholder="Descrição"
              className="min-h-24 w-full rounded-xl border border-border px-3.5 py-3 text-sm outline-none focus:border-brand"
            />
          </label>
        </div>
        <button
          disabled={saving || clients.length === 0}
          className="mt-5 w-full rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving
            ? "Criando..."
            : clients.length === 0
              ? "Cadastre um cliente primeiro"
              : "Criar sistema"}
        </button>
      </form>
      <section>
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
                <th className="px-5 py-4">Sistema</th>
                <th className="px-5 py-4">Cliente</th>
                <th className="px-5 py-4">Tipo</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Módulos</th>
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
                    Nenhum Sistema Filho cadastrado.
                  </td>
                </tr>
              ) : (
                table.visible.map((system) => (
                  <tr key={system.id}>
                    <td className="px-5 py-4 font-medium text-foreground">
                      {system.name}
                      <p className="mt-1 text-xs text-muted">/{system.slug}</p>
                    </td>
                    <td className="px-5 py-4 text-dim">
                      {system.clients?.company_name || "—"}
                    </td>
                    <td className="px-5 py-4 text-dim">
                      {types.find((type) => type.value === system.system_type)
                        ?.label || system.system_type}
                    </td>
                    <td className="px-5 py-4 text-dim">
                      <Status value={system.status} />
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        href={`/admin/systems/${system.id}/modules`}
                        className="text-xs font-semibold text-brand"
                      >
                        Configurar
                      </Link>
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
