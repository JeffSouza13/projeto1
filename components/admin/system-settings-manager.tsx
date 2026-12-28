"use client";

import { useEffect, useState } from "react";

type Settings = { company_name: string; primary_color: string; secondary_color: string; contact_email: string; contact_phone: string };

export function SystemSettingsManager({ systemId }: { systemId: string }) {
  const [systemName, setSystemName] = useState("");
  const [settings, setSettings] = useState<Settings>({ company_name: "", primary_color: "#22766c", secondary_color: "#17202a", contact_email: "", contact_phone: "" });
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const request = async () => {
      const response = await fetch(`/api/admin/systems/${systemId}/settings`, { cache: "no-store" });
      const data = await response.json();
      if (!active) return;
      if (!response.ok) setMessage(data.error || "Não foi possível carregar as configurações.");
      else { setSystemName(data.system.name); setSettings(data.settings); }
    };
    void request();
    return () => { active = false; };
  }, [systemId]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setMessage("");
    const response = await fetch(`/api/admin/systems/${systemId}/settings`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(settings) });
    const data = await response.json();
    setMessage(response.ok ? "Configurações salvas." : data.error || "Não foi possível salvar.");
    if (response.ok) setSettings(data.settings);
    setSaving(false);
  };

  const field = (label: string, key: keyof Settings, type = "text") => <label className="block"><span className="text-sm font-medium text-[#536174]">{label}</span><input required={key === "company_name"} type={type} value={settings[key]} onChange={(event) => setSettings({ ...settings, [key]: event.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe4eb] px-3.5 py-3 text-sm outline-none focus:border-[#22766c]" /></label>;

  return <form onSubmit={save} className="rounded-2xl border border-[#e7eaf0] bg-white p-6 shadow-[0_4px_20px_rgba(23,32,42,0.03)]"><h1 className="text-2xl font-semibold text-[#17202a]">Identidade de {systemName || "Sistema Filho"}</h1><p className="mt-2 text-sm text-[#728092]">Essas informações serão usadas no ambiente autorizado do cliente.</p><div className="mt-6 grid gap-5 sm:grid-cols-2">{field("Nome exibido", "company_name")}{field("E-mail de contato", "contact_email", "email")}{field("Telefone de contato", "contact_phone")}{field("Cor principal", "primary_color", "text")}{field("Cor secundária", "secondary_color", "text")}</div>{message ? <p className="mt-5 rounded-lg bg-[#f1f8f6] px-3 py-2.5 text-sm text-[#22766c]">{message}</p> : null}<button disabled={saving} className="mt-6 rounded-xl bg-[#22766c] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Salvando..." : "Salvar configurações"}</button></form>;
}
