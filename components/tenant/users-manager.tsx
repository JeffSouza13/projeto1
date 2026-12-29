"use client";
import { FormAlert } from "@/components/auth/auth-card";
import { useTable, Status } from "@/components/ui/table";

import { useEffect, useState } from "react";

type Permission = { key: string; name: string; description: string };
type Member = {
  user_id: string;
  email: string;
  role: "admin" | "member";
  status: "active" | "inactive";
  created_at: string;
  permission_keys: string[];
};

export function TenantUsersManager({ slug }: { slug: string }) {
  const [users, setUsers] = useState<Member[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    role: "member",
  });
  const load = async () => {
    const response = await fetch(`/api/app/${slug}/users`, {
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok)
      setMessage(data.error || "Não foi possível carregar os usuários.");
    else {
      setUsers(data.users);
      setPermissions(data.permissions);
      setCanManage(data.can_manage);
    }
  };
  useEffect(() => {
    let active = true;
    const request = async () => {
      const response = await fetch(`/api/app/${slug}/users`, {
        cache: "no-store",
      });
      const data = await response.json();
      if (!active) return;
      if (!response.ok)
        setMessage(data.error || "Não foi possível carregar os usuários.");
      else {
        setUsers(data.users);
        setPermissions(data.permissions);
        setCanManage(data.can_manage);
      }
    };
    void request();
    return () => {
      active = false;
    };
  }, [slug]);
  const invite = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const response = await fetch(`/api/app/${slug}/users`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    if (!response.ok)
      setMessage(data.error || "Não foi possível convidar o usuário.");
    else {
      setForm({ full_name: "", email: "", role: "member" });
      setMessage(data.invited ? "Convite enviado." : "Usuário vinculado.");
      await load();
    }
    setSaving(false);
  };
  const update = async (user_id: string, changes: Record<string, unknown>) => {
    const response = await fetch(`/api/app/${slug}/users`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ user_id, ...changes }),
    });
    const data = await response.json();
    if (!response.ok) setMessage(data.error || "Não foi possível atualizar.");
    else await load();
  };
  const table = useTable(users, true);
  return (
    <div className="space-y-6">
      {canManage ? (
        <form
          onSubmit={invite}
          className="grid gap-3 rounded-2xl border border-border bg-surface p-6 shadow-card sm:grid-cols-[1fr_1fr_180px_auto]"
        >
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
          <select
            aria-label="Função"
            value={form.role}
            onChange={(event) => setForm({ ...form, role: event.target.value })}
            className="rounded-xl border border-border bg-surface px-3.5 py-3 text-sm"
          >
            <option value="member">Funcionário</option>
            <option value="admin">Administrador</option>
          </select>
          <button
            disabled={saving}
            className="rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Enviando..." : "Convidar"}
          </button>
        </form>
      ) : (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-muted">
          Você possui acesso somente de consulta neste ambiente.
        </p>
      )}
      <FormAlert message={message} success={["Convite enviado.", "Usuário vinculado."].includes(message)} />
      {table.controls}
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="min-w-full divide-y divide-border text-left text-sm">
          <thead className="bg-background text-xs uppercase text-muted">
            <tr>
              <th className="px-5 py-4">E-mail</th>
              <th className="px-5 py-4">Função</th>
              <th className="px-5 py-4">Permissões</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {table.visible.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted">
                  Nenhum usuário vinculado.
                </td>
              </tr>
            ) : (
              table.visible.map((user) => (
                <tr key={user.user_id}>
                  <td className="px-5 py-4 text-foreground">{user.email}</td>
                  <td className="px-5 py-4">
                    <select
                      aria-label="Selecionar função ou ambiente"
                      disabled={!canManage}
                      value={user.role}
                      onChange={(event) =>
                        void update(user.user_id, { role: event.target.value })
                      }
                      className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"
                    >
                      <option value="member">Funcionário</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </td>
                  <td className="min-w-64 px-5 py-4">
                    <div className="space-y-2">
                      {permissions.map((permission) => (
                        <label
                          key={permission.key}
                          className="flex items-center gap-2 text-xs text-dim"
                        >
                          <input
                            type="checkbox"
                            checked={user.permission_keys.includes(
                              permission.key,
                            )}
                            disabled={!canManage || user.role === "admin"}
                            onChange={(event) =>
                              void update(user.user_id, {
                                permission_keys: event.target.checked
                                  ? [...user.permission_keys, permission.key]
                                  : user.permission_keys.filter(
                                      (key) => key !== permission.key,
                                    ),
                              })
                            }
                            className="accent-brand"
                          />
                          {permission.name}
                        </label>
                      ))}
                    </div>
                    {user.role === "admin" ? (
                      <span className="text-xs text-muted">
                        Administrador possui acesso completo.
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-4 text-dim">
                    <Status value={user.status} />
                  </td>
                  <td className="px-5 py-4">
                    <button
                      disabled={!canManage}
                      onClick={() =>
                        void update(user.user_id, {
                          status:
                            user.status === "active" ? "inactive" : "active",
                        })
                      }
                      className="text-xs font-semibold text-dim disabled:opacity-50"
                    >
                      {user.status === "active" ? "Desativar" : "Ativar"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
