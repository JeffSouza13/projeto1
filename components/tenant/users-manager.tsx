"use client";

import { FormAlert } from "@/components/auth/auth-card";
import { useTable, Status } from "@/components/ui/table";
import { Button, Input, Surface } from "@/components/ui/primitives";
import { ChevronDown, ChevronUp, KeyRound, Save, UserPlus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type Permission = { key: string; name: string; description: string };
type Member = {
  user_id: string;
  email: string;
  role: "admin" | "member";
  status: "active" | "inactive";
  created_at: string;
  permission_keys: string[];
};

const permissionLabels: Record<string, string> = {
  "agenda.view": "Consultar agendamentos",
  "agenda.manage": "Gerenciar agendamentos",
  "clients.view": "Consultar clientes do estabelecimento",
  "clients.manage": "Gerenciar clientes do estabelecimento",
  "finance.view": "Consultar financeiro",
  "finance.manage": "Gerenciar financeiro",
  "reports.view": "Consultar relatórios",
  "settings.view": "Consultar configurações",
  "settings.manage": "Gerenciar configurações",
  "users.view": "Consultar usuários",
  "users.manage": "Gerenciar usuários",
};

const permissionGroups: Array<{ title: string; keys: string[] }> = [
  { title: "Operação", keys: ["agenda", "clients", "finance", "reports"] },
  { title: "Administração", keys: ["settings", "users"] },
];

export function TenantUsersManager({ slug, currentUserId }: { slug: string; currentUserId: string }) {
  const [users, setUsers] = useState<Member[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string[]>>({});
  const [expanded, setExpanded] = useState<string[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [savingUser, setSavingUser] = useState("");
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ full_name: "", email: "", role: "member" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/app/${slug}/users`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error || "Não foi possível carregar os usuários.");
        return;
      }
      const nextUsers = data.users as Member[];
      setUsers(nextUsers);
      setPermissions(data.permissions as Permission[]);
      setCanManage(data.can_manage);
    } catch {
      setMessage("Não foi possível carregar os usuários. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const invite = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/app/${slug}/users`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error || "Não foi possível convidar o usuário.");
        return;
      }
      setForm({ full_name: "", email: "", role: "member" });
      setMessage(data.invited ? "Convite enviado." : "Usuário vinculado.");
      await load();
    } catch {
      setMessage("Não foi possível convidar o usuário. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  const update = async (userId: string, changes: Partial<Pick<Member, "role" | "status" | "permission_keys">>) => {
    setSavingUser(userId);
    setMessage("");
    try {
      const response = await fetch(`/api/app/${slug}/users`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ user_id: userId, ...changes }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error || "Não foi possível atualizar o usuário.");
        return;
      }
      setUsers((current) => current.map((user) =>
        user.user_id === userId ? { ...user, ...changes } : user,
      ));
      if (changes.permission_keys) {
        setDrafts((current) => {
          const next = { ...current };
          delete next[userId];
          return next;
        });
        setMessage("Permissões salvas.");
      }
    } catch {
      setMessage("Não foi possível atualizar o usuário. Tente novamente.");
    } finally {
      setSavingUser("");
    }
  };

  const togglePermission = (user: Member, key: string) => {
    setDrafts((current) => {
      const selected = current[user.user_id] ?? user.permission_keys;
      return {
        ...current,
        [user.user_id]: selected.includes(key)
          ? selected.filter((item) => item !== key)
          : [...selected, key],
      };
    });
  };

  const table = useTable(users, true);
  const configuredPermissions = permissions.filter((permission) =>
    Object.hasOwn(permissionLabels, permission.key),
  );

  return (
    <div className="space-y-5">
      {loading ? null : canManage ? (
        <Surface className="overflow-hidden">
          <div className="flex items-start gap-3 border-b border-border px-5 py-4 sm:px-6">
            <span className="mt-0.5 rounded-xl bg-brand-soft p-2 text-brand">
              <UserPlus aria-hidden="true" size={18} />
            </span>
            <div>
              <h2 className="font-semibold text-foreground">Adicionar usuário</h2>
              <p className="mt-1 text-sm text-muted">Convide alguém para este ambiente e escolha o nível de acesso.</p>
            </div>
          </div>
          <form onSubmit={invite} className="grid gap-4 p-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_190px_auto] lg:items-end">
            <Input
              label="Nome completo"
              autoComplete="name"
              required
              value={form.full_name}
              onChange={(event) => setForm({ ...form, full_name: event.target.value })}
              placeholder="Ex.: Maria da Silva"
            />
            <Input
              label="E-mail"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="nome@empresa.com"
            />
            <label className="block text-sm font-medium text-foreground">
              Função inicial
              <select
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value })}
                className="mt-2 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-brand focus:ring-4 focus:ring-brand-soft"
              >
                <option value="member">Funcionário</option>
                <option value="admin">Administrador</option>
              </select>
            </label>
            <Button disabled={saving || !!savingUser} className="min-h-11 sm:self-end">
              {saving ? "Enviando convite…" : "Convidar usuário"}
            </Button>
          </form>
        </Surface>
      ) : (
        <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">
          Você possui acesso somente para consulta neste ambiente.
        </p>
      )}

      {message && <FormAlert message={message} success={["Convite enviado.", "Usuário vinculado.", "Permissões salvas."].includes(message)} />}

      <Surface className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="font-semibold text-foreground">Acessos do ambiente</h2>
            <p className="mt-1 text-sm text-muted">Funções, permissões e situação dos usuários vinculados.</p>
          </div>
          <div className="text-sm text-muted">{users.length} {users.length === 1 ? "usuário" : "usuários"}</div>
        </div>
        <div className="@container space-y-4 p-4 sm:px-6">
          <div className="@max-[34rem]:[&_input]:basis-full @max-[20rem]:[&_select]:basis-full @max-[20rem]:[&_span]:mr-auto @max-[20rem]:[&_span]:ml-0">
            {table.controls}
          </div>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="block w-full text-left text-sm @min-[52rem]:table">
              <thead className="hidden bg-background text-[11px] font-semibold uppercase tracking-[0.12em] text-muted @min-[52rem]:table-header-group">
                <tr>
                  <th className="px-4 py-3">Usuário</th>
                  <th className="px-4 py-3">Função</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Gerenciar</th>
                </tr>
              </thead>
              <tbody className="block divide-y divide-border @min-[52rem]:table-row-group">
                {loading ? (
                  <tr><td colSpan={4} className="px-4 py-12 text-center text-muted">Carregando usuários…</td></tr>
                ) : table.visible.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-12 text-center text-muted">Nenhum usuário encontrado.</td></tr>
                ) : table.visible.map((user) => {
                  const isExpanded = expanded.includes(user.user_id);
                  const selected = drafts[user.user_id] ?? user.permission_keys;
                  const saved = user.permission_keys;
                  const dirty = selected.length !== saved.length || selected.some((key) => !saved.includes(key));
                  return (
                    <UserRows
                      key={user.user_id}
                      user={user}
                      permissions={configuredPermissions}
                      selected={selected}
                      isExpanded={isExpanded}
                      canManage={canManage && currentUserId !== user.user_id}
                      busy={saving || !!savingUser}
                      saving={savingUser === user.user_id}
                      dirty={dirty}
                      onToggleExpanded={() => setExpanded((current) => isExpanded ? current.filter((id) => id !== user.user_id) : [...current, user.user_id])}
                      onRoleChange={(role) => void update(user.user_id, { role })}
                      onStatusToggle={() => void update(user.user_id, { status: user.status === "active" ? "inactive" : "active" })}
                      onPermissionToggle={(key) => togglePermission(user, key)}
                      onSavePermissions={() => void update(user.user_id, { permission_keys: selected })}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted">Administradores têm acesso completo neste ambiente. Funcionários recebem somente as permissões selecionadas.</p>
        </div>
      </Surface>
    </div>
  );
}

function UserRows({
  user,
  permissions,
  selected,
  isExpanded,
  canManage,
  busy,
  saving,
  dirty,
  onToggleExpanded,
  onRoleChange,
  onStatusToggle,
  onPermissionToggle,
  onSavePermissions,
}: {
  user: Member;
  permissions: Permission[];
  selected: string[];
  isExpanded: boolean;
  canManage: boolean;
  busy: boolean;
  saving: boolean;
  dirty: boolean;
  onToggleExpanded: () => void;
  onRoleChange: (role: Member["role"]) => void;
  onStatusToggle: () => void;
  onPermissionToggle: (key: string) => void;
  onSavePermissions: () => void;
}) {
  const available = permissions.filter((permission) => permission.key.endsWith(".view") || permission.key.endsWith(".manage"));
  const manageable = available.filter((permission) => permission.key.endsWith(".manage"));
  const viewable = available.filter((permission) => permission.key.endsWith(".view"));

  return (
    <>
      <tr className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 align-middle @min-[52rem]:table-row @min-[52rem]:[&>td]:p-4">
        <td className="col-span-2 min-w-0">
          <p className="font-medium wrap-anywhere text-foreground">{user.email || "E-mail indisponível"}</p>
          <p className="mt-1 text-xs text-muted">Vinculado em {new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(user.created_at))}</p>
        </td>
        <td className="min-w-0">
          <select
            aria-label={`Função de ${user.email}`}
            disabled={!canManage || busy}
            value={user.role}
            onChange={(event) => onRoleChange(event.target.value as Member["role"])}
            className="min-h-9 rounded-lg border border-border bg-surface px-3 text-sm disabled:opacity-60"
          >
            <option value="member">Funcionário</option>
            <option value="admin">Administrador</option>
          </select>
        </td>
        <td><Status value={user.status} /></td>
        <td className="col-span-2 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 @min-[52rem]:justify-end">
            <Button type="button" variant="secondary" aria-expanded={isExpanded} className="gap-2 px-3" onClick={onToggleExpanded}>
              <KeyRound aria-hidden="true" size={15} />
              {isExpanded ? "Fechar permissões" : "Permissões"}
              {isExpanded ? <ChevronUp aria-hidden="true" size={15} /> : <ChevronDown aria-hidden="true" size={15} />}
            </Button>
            {canManage && <Button type="button" variant="ghost" disabled={busy} onClick={onStatusToggle}>
              {saving ? "Salvando…" : user.status === "active" ? "Desativar" : "Ativar"}
            </Button>}
          </div>
        </td>
      </tr>
      {isExpanded && (
        <tr className="block @min-[52rem]:table-row">
          <td colSpan={4} className="block bg-background p-3! @min-[52rem]:table-cell @min-[52rem]:p-4!">
            <div className="min-w-0 wrap-anywhere @min-[34rem]:rounded-xl @min-[34rem]:border @min-[34rem]:border-border @min-[34rem]:bg-surface @min-[34rem]:p-5">
              {user.role === "admin" ? (
                <div className="flex items-start gap-3 rounded-lg bg-brand-soft p-4 text-sm text-brand">
                  <KeyRound aria-hidden="true" className="mt-0.5 shrink-0" size={17} />
                  <div><p className="font-semibold">Acesso completo</p><p className="mt-1">A função Administrador já inclui todas as permissões deste sistema.</p></div>
                </div>
              ) : (
                <>
                  <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div><h3 className="font-semibold text-foreground">Permissões de funcionário</h3><p className="mt-1 text-sm text-muted">Marque o que esta pessoa pode consultar ou gerenciar.</p></div>
                    <span className="text-xs text-muted">{selected.length} selecionadas</span>
                  </div>
                  <div className="grid gap-4 @min-[58rem]:grid-cols-2">
                    {permissionGroups.map((group) => {
                      const groupPermissions = available.filter((permission) => group.keys.includes(permission.key.split(".")[0] || ""));
                      if (groupPermissions.length === 0) return null;
                      return (
                        <section key={group.title} className="rounded-xl border border-border bg-surface p-3 @min-[34rem]:p-4">
                          <h4 className="mb-3 text-xs font-semibold uppercase tracking-[0.1em] text-muted">{group.title}</h4>
                          <div className="space-y-4">
                            {[manageable, viewable].map((bucket, bucketIndex) => {
                              const entries = groupPermissions.filter((permission) => bucket.includes(permission));
                              if (entries.length === 0) return null;
                              return (
                                <div key={bucketIndex}>
                                  <p className="mb-2 text-xs font-medium text-muted">{bucketIndex === 0 ? "Gerenciar" : "Consultar"}</p>
                                  <div className="grid gap-2 @min-[34rem]:grid-cols-2">
                                    {entries.map((permission) => (
                                      <label key={permission.key} className="flex min-h-10 cursor-pointer items-start gap-3 rounded-lg px-2.5 py-2 text-sm text-foreground transition hover:bg-background has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
                                        <input
                                          type="checkbox"
                                          checked={selected.includes(permission.key)}
                                          disabled={!canManage || saving}
                                          onChange={() => onPermissionToggle(permission.key)}
                                          className="mt-0.5 size-4 shrink-0 accent-brand"
                                        />
                                        <span>{permissionLabels[permission.key] || permission.name}</span>
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                  {canManage && (
                    <div className="mt-4 flex justify-end">
                      <Button type="button" disabled={!dirty || busy} onClick={onSavePermissions} className="gap-2">
                        <Save aria-hidden="true" size={15} />
                        {saving ? "Salvando…" : "Salvar permissões"}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
