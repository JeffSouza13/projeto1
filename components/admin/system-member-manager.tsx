"use client";
import { FormAlert } from "@/components/auth/auth-card";

import { useEffect, useState } from "react";

type System = {
  id: string;
  name: string;
  clients?: { company_name: string } | null;
};

export function SystemMemberManager() {
  const [systems, setSystems] = useState<System[]>([]);
  const [form, setForm] = useState({
    system_id: "",
    full_name: "",
    email: "",
    role: "admin",
  });
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    const load = async () => {
      const response = await fetch("/api/admin/systems", { cache: "no-store" });
      const data = await response.json();
      if (active && response.ok) setSystems(data.systems);
    };
    void load();
    return () => {
      active = false;
    };
  }, []);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const response = await fetch("/api/admin/system-members", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    setMessage(
      response.ok
        ? data.invited
          ? "Convite enviado e administrador vinculado."
          : "Administrador vinculado com sucesso."
        : data.error || "Não foi possível vincular o administrador.",
    );
    if (response.ok) setForm({ ...form, full_name: "", email: "" });
    setSaving(false);
  };
  return (
    <form
      onSubmit={submit}
      className="grid gap-4 rounded-2xl border border-border bg-surface p-6 shadow-card"
    >
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Primeiro administrador do Sistema Filho
        </h2>
        <p className="mt-1 text-sm text-muted">
          O usuário receberá um convite seguro por e-mail.
        </p>
      </div>
      <select
        aria-label="Selecionar função ou ambiente"
        required
        value={form.system_id}
        onChange={(event) =>
          setForm({ ...form, system_id: event.target.value })
        }
        className="rounded-xl border border-border bg-surface px-3.5 py-3 text-sm outline-none focus:border-brand"
      >
        <option value="">Selecione o sistema</option>
        {systems.map((system) => (
          <option key={system.id} value={system.id}>
            {system.name}
            {system.clients?.company_name
              ? ` — ${system.clients.company_name}`
              : ""}
          </option>
        ))}
      </select>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          Nome completo
          <input
            required
            value={form.full_name}
            onChange={(event) =>
              setForm({ ...form, full_name: event.target.value })
            }
            aria-label="Nome completo"
            placeholder="Nome completo"
            className="rounded-xl border border-border px-3.5 py-3 text-sm outline-none focus:border-brand"
          />
        </label>
        <label className="block">
          E-mail
          <input
            required
            type="email"
            value={form.email}
            onChange={(event) =>
              setForm({ ...form, email: event.target.value })
            }
            aria-label="E-mail"
            placeholder="E-mail"
            className="rounded-xl border border-border px-3.5 py-3 text-sm outline-none focus:border-brand"
          />
        </label>
      </div>
      <FormAlert message={message} success={["Convite enviado e administrador vinculado.", "Administrador vinculado com sucesso."].includes(message)} />
      <button
        disabled={saving || systems.length === 0}
        className="w-fit rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
      >
        {saving ? "Processando..." : "Vincular administrador"}
      </button>
    </form>
  );
}
