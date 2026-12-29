"use client";
import { FormAlert } from "@/components/auth/auth-card";

import { useEffect, useState } from "react";
import Link from "next/link";

type CatalogItem = { key: string; name: string };

export function SystemModulesManager({ systemId }: { systemId: string }) {
  const [systemName, setSystemName] = useState("");
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch(`/api/admin/systems/${systemId}/modules`, {
      cache: "no-store",
    }).then(async (response) => {
      const data = await response.json();
      if (!active) return;
      if (!response.ok)
        setMessage(data.error || "Não foi possível carregar os módulos.");
      else {
        setSystemName(data.system.name);
        setCatalog(data.catalog);
        setSelected(data.enabled);
      }
    });
    return () => {
      active = false;
    };
  }, [systemId]);

  const save = async () => {
    setSaving(true);
    setMessage("");
    const response = await fetch(`/api/admin/systems/${systemId}/modules`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ modules: selected }),
    });
    const data = await response.json();
    setMessage(
      response.ok
        ? "Módulos atualizados."
        : data.error || "Não foi possível atualizar os módulos.",
    );
    setSaving(false);
  };

  return (
    <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
      <h1 className="text-2xl font-semibold text-foreground">
        Módulos de {systemName || "Sistema Filho"}
      </h1>
      <p className="mt-2 text-sm text-muted">
        Habilite somente os módulos contratados e disponíveis neste ambiente.
      </p>
      <Link
        href={`/admin/systems/${systemId}/settings`}
        className="mt-4 inline-block text-sm font-semibold text-brand"
      >
        Editar identidade e contatos →
      </Link>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {catalog.map((module) => (
          <label
            key={module.key}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-4"
          >
            <input
              type="checkbox"
              checked={selected.includes(module.key)}
              onChange={(event) =>
                setSelected((current) =>
                  event.target.checked
                    ? [...current, module.key]
                    : current.filter((key) => key !== module.key),
                )
              }
              className="h-4 w-4 accent-brand"
            />
            <span className="text-sm font-medium text-foreground">
              {module.name}
            </span>
          </label>
        ))}
      </div>
      <FormAlert message={message} success={["Módulos atualizados."].includes(message)} />
      <button
        onClick={() => void save()}
        disabled={saving || catalog.length === 0}
        className="mt-6 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
      >
        {saving ? "Salvando..." : "Salvar módulos"}
      </button>
    </section>
  );
}
