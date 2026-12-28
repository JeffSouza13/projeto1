"use client";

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
    void fetch(`/api/admin/systems/${systemId}/modules`, { cache: "no-store" }).then(async (response) => {
      const data = await response.json();
      if (!active) return;
      if (!response.ok) setMessage(data.error || "Não foi possível carregar os módulos.");
      else { setSystemName(data.system.name); setCatalog(data.catalog); setSelected(data.enabled); }
    });
    return () => { active = false; };
  }, [systemId]);

  const save = async () => {
    setSaving(true); setMessage("");
    const response = await fetch(`/api/admin/systems/${systemId}/modules`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ modules: selected }) });
    const data = await response.json();
    setMessage(response.ok ? "Módulos atualizados." : data.error || "Não foi possível atualizar os módulos.");
    setSaving(false);
  };

  return <section className="rounded-2xl border border-[#e7eaf0] bg-white p-6 shadow-[0_4px_20px_rgba(23,32,42,0.03)]"><h1 className="text-2xl font-semibold text-[#17202a]">Módulos de {systemName || "Sistema Filho"}</h1><p className="mt-2 text-sm text-[#728092]">Habilite somente os módulos contratados e disponíveis neste ambiente.</p><Link href={`/admin/systems/${systemId}/settings`} className="mt-4 inline-block text-sm font-semibold text-[#22766c]">Editar identidade e contatos →</Link><div className="mt-6 grid gap-3 sm:grid-cols-2">{catalog.map((module) => <label key={module.key} className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#eef0f3] p-4"><input type="checkbox" checked={selected.includes(module.key)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, module.key] : current.filter((key) => key !== module.key))} className="h-4 w-4 accent-[#22766c]" /><span className="text-sm font-medium text-[#17202a]">{module.name}</span></label>)}</div>{message ? <p className="mt-5 rounded-lg bg-[#f1f8f6] px-3 py-2.5 text-sm text-[#22766c]">{message}</p> : null}<button onClick={() => void save()} disabled={saving || catalog.length === 0} className="mt-6 rounded-xl bg-[#22766c] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Salvando..." : "Salvar módulos"}</button></section>;
}
