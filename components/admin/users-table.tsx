"use client";
import { useTable, Status, ConfirmDelete } from "@/components/ui/table";

import { useEffect, useState } from "react";

type AdminUser = {
  id: string;
  full_name: string;
  email: string;
  role: "owner" | "platform_staff" | "user";
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
};

export function UsersTable({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const load = async (search = query) => {
    setLoading(true);
    const response = await fetch(
      `/api/admin/users?q=${encodeURIComponent(search)}`,
      { cache: "no-store" },
    );
    const data = await response.json();
    if (!response.ok)
      setMessage(data.error || "Não foi possível carregar os usuários.");
    else {
      setUsers(data.users);
      setMessage("");
    }
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    const request = async () => {
      const response = await fetch("/api/admin/users?q=", {
        cache: "no-store",
      });
      const data = await response.json();
      if (!active) return;
      if (!response.ok)
        setMessage(data.error || "Não foi possível carregar os usuários.");
      else {
        setUsers(data.users);
        setMessage("");
      }
      setLoading(false);
    };
    void request();
    return () => {
      active = false;
    };
  }, []);

  const update = async (body: Record<string, string>) => {
    setMessage("");
    const response = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error || "Não foi possível atualizar.");
      return;
    }
    setUsers((items) =>
      items.map((item) =>
        item.id === data.user.id ? { ...item, ...data.user } : item,
      ),
    );
    setEditingId(null);
  };

  const remove = async (id: string) => {
    const response = await fetch("/api/admin/users", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!response.ok) {
      const data = await response.json();
      setMessage(data.error || "Não foi possível excluir.");
      return;
    }
    setUsers((items) => items.filter((item) => item.id !== id));
  };

  const table = useTable(users, false);
  return (
    <div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void load();
        }}
        className="mb-5 flex gap-3"
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Pesquisar por nome ou e-mail"
          placeholder="Pesquisar por nome ou e-mail"
          className="w-full rounded-xl border border-border px-4 py-3 text-sm outline-none focus:border-brand"
        />
        <button className="rounded-xl bg-brand px-5 text-sm font-semibold text-white">
          Pesquisar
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
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="min-w-full divide-y divide-border text-left text-sm">
          <thead className="bg-background text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-5 py-4">Usuário</th>
              <th className="px-5 py-4">Função</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Cadastro</th>
              <th className="px-5 py-4">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-surface">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted">
                  Carregando usuários...
                </td>
              </tr>
            ) : table.visible.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted">
                  Nenhum usuário encontrado.
                </td>
              </tr>
            ) : (
              table.visible.map((user) => (
                <tr key={user.id}>
                  <td className="px-5 py-4">
                    {editingId === user.id ? (
                      <div className="flex min-w-64 gap-2">
                        <input
                          value={editingName}
                          onChange={(event) =>
                            setEditingName(event.target.value)
                          }
                          className="w-full rounded-lg border border-border px-2 py-1.5"
                        />
                        <button
                          onClick={() =>
                            void update({ id: user.id, full_name: editingName })
                          }
                          className="text-xs font-semibold text-brand"
                        >
                          Salvar
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="font-medium text-foreground">
                          {user.full_name}
                        </p>
                        <p className="mt-1 text-xs text-muted">{user.email}</p>
                      </>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <select
                      aria-label="Selecionar função ou ambiente"
                      disabled={user.id === currentUserId}
                      value={user.role}
                      onChange={(event) =>
                        void update({ id: user.id, role: event.target.value })
                      }
                      className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs disabled:opacity-50"
                    >
                      <option value="user">Usuário</option>
                      <option value="platform_staff">
                        Equipe da plataforma
                      </option>
                      <option value="owner">Proprietário</option>
                    </select>
                  </td>
                  <td className="px-5 py-4">
                    <Status value={user.status} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-muted">
                    {new Date(user.created_at).toLocaleDateString("pt-BR")}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex min-w-40 gap-3 text-xs font-semibold">
                      <button
                        onClick={() => {
                          setEditingId(user.id);
                          setEditingName(user.full_name);
                        }}
                        className="text-brand"
                      >
                        Editar
                      </button>
                      {user.id !== currentUserId ? (
                        <>
                          <button
                            onClick={() =>
                              void update({
                                id: user.id,
                                status:
                                  user.status === "active"
                                    ? "inactive"
                                    : "active",
                              })
                            }
                            className="text-dim"
                          >
                            {user.status === "active" ? "Desativar" : "Ativar"}
                          </button>
                          <ConfirmDelete
                            onConfirm={() => void remove(user.id)}
                          />
                        </>
                      ) : null}
                    </div>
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
