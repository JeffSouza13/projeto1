"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Surface } from "@/components/ui/primitives";

type CatalogItem = { key: string; name: string; description: string; status: "available" | "development" | "unavailable"; order: number; dependencies: string[] };

export function SystemModulesManager({ systemId }: { systemId: string }) {
  const router = useRouter();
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
      else { setSystemName(data.system.name); setCatalog(data.catalog); setSelected(data.enabled.filter((key: string) => data.catalog.some((item: CatalogItem) => item.key === key && item.status === "available"))); }
    }).catch(() => { if (active) setMessage("Não foi possível carregar os módulos."); });
    return () => { active = false; };
  }, [systemId]);
  async function save() {
    setSaving(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/systems/${systemId}/modules`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ modules: selected }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível atualizar os módulos.");
      setMessage("Módulos atualizados para este sistema.");
      router.refresh();
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : "Falha ao atualizar módulos."); }
    finally { setSaving(false); }
  }
  return <Surface className="p-6"><h1 className="text-2xl font-semibold text-foreground">Módulos de {systemName || "Sistema Filho"}</h1><p className="mt-2 text-sm text-muted">Habilite módulos por ambiente. A mudança se aplica somente a este sistema.</p><Link href={`/admin/systems/${systemId}/settings`} className="mt-4 inline-block text-sm font-semibold text-brand">Editar identidade e contatos →</Link>
    <div className="mt-6 grid gap-3 sm:grid-cols-2">{[...catalog].sort((a,b)=>a.order-b.order).map((module) => <label key={module.key} className={`flex items-start gap-3 rounded-xl border border-border p-4 ${module.status === "available" ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}><input type="checkbox" disabled={saving || module.status !== "available"} checked={selected.includes(module.key)} onChange={(event) => setSelected((current) => event.target.checked ? [...current,module.key] : current.filter((key) => key !== module.key))} className="mt-1 h-4 w-4 accent-brand"/><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-foreground">{module.name}</span><span className="mt-1 block text-xs text-muted">{module.description}{module.dependencies.length > 0 && <span className="mt-1 block">Depende de {module.dependencies.map(key => catalog.find(item => item.key === key)?.name || key).join(", ")}</span>}</span></span><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${module.status === "available" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>{module.status === "available" ? "Disponível" : module.status === "development" ? "Em desenvolvimento" : "Indisponível"}</span></label>)}</div>
    {message && <p role="status" className="mt-4 rounded-xl bg-brand-soft p-3 text-sm text-brand">{message}</p>}<Button onClick={() => void save()} disabled={saving || catalog.length === 0} className="mt-6">{saving ? "Salvando…" : "Salvar módulos"}</Button>
  </Surface>;
}
