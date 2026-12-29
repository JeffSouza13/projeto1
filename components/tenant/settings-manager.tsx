"use client";
import { FormAlert } from "@/components/auth/auth-card";

import { useEffect, useState } from "react";

type Settings = {
  company_name: string;
  primary_color: string;
  secondary_color: string;
  contact_email: string;
  contact_phone: string;
};

export function TenantSettingsManager({ slug }: { slug: string }) {
  const [settings, setSettings] = useState<Settings>({
    company_name: "",
    primary_color: "#22766c",
    secondary_color: "#17202a",
    contact_email: "",
    contact_phone: "",
  });
  const [canManage, setCanManage] = useState(false);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    const request = async () => {
      const response = await fetch(`/api/app/${slug}/settings`, {
        cache: "no-store",
      });
      const data = await response.json();
      if (!active) return;
      if (!response.ok)
        setMessage(data.error || "Não foi possível carregar as configurações.");
      else {
        setSettings({
          company_name: data.settings.company_name ?? data.system?.name ?? "",
          primary_color: data.settings.primary_color ?? "#4338ca",
          secondary_color: data.settings.secondary_color ?? "#24796d",
          contact_email: data.settings.contact_email ?? "",
          contact_phone: data.settings.contact_phone ?? "",
        });
        setCanManage(data.can_manage);
      }
    };
    void request();
    return () => {
      active = false;
    };
  }, [slug]);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const response = await fetch(`/api/app/${slug}/settings`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(settings),
    });
    const data = await response.json();
    setMessage(
      response.ok
        ? "Configurações salvas."
        : data.error || "Não foi possível salvar.",
    );
    if (response.ok) setSettings(data.settings);
    setSaving(false);
  };
  const field = (label: string, key: keyof Settings, type = "text") => (
    <label className="block">
      <span className="text-sm font-medium text-dim">{label}</span>
      <input
        disabled={!canManage}
        required={key === "company_name"}
        type={type}
        value={settings[key]}
        onChange={(event) =>
          setSettings({ ...settings, [key]: event.target.value })
        }
        className="mt-2 w-full rounded-xl border border-border px-3.5 py-3 text-sm outline-none focus:border-brand disabled:bg-background"
      />
    </label>
  );
  return (
    <form
      onSubmit={save}
      className="rounded-2xl border border-border bg-surface p-6 shadow-card"
    >
      <h1 className="text-2xl font-semibold text-foreground">
        Configurações do ambiente
      </h1>
      <p className="mt-2 text-sm text-muted">
        Defina as informações exibidas neste Sistema Filho.
      </p>
      {!canManage ? (
        <p className="mt-5 rounded-xl border border-border bg-background p-4 text-sm text-muted">
          Você possui acesso somente de consulta.
        </p>
      ) : null}
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {field("Nome exibido", "company_name")}
        {field("E-mail de contato", "contact_email", "email")}
        {field("Telefone de contato", "contact_phone")}
        {field("Cor principal", "primary_color")}
        {field("Cor secundária", "secondary_color")}
      </div>
      <FormAlert message={message} success={["Configurações salvas."].includes(message)} />
      {canManage ? (
        <button
          disabled={saving}
          className="mt-6 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? "Salvando..." : "Salvar configurações"}
        </button>
      ) : null}
    </form>
  );
}
