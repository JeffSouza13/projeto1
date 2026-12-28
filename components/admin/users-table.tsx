"use client";

import { useEffect, useState } from "react";

type AdminUser = { id: string; full_name: string; email: string; role: "owner" | "platform_staff" | "user"; status: "active" | "inactive"; created_at: string; updated_at: string };

export function UsersTable({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const load = async (search = query) => {
    setLoading(true);
    const response = await fetch(`/api/admin/users?q=${encodeURIComponent(search)}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) setMessage(data.error || "Não foi possível carregar os usuários.");
    else { setUsers(data.users); setMessage(""); }
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    const request = async () => {
      const response = await fetch("/api/admin/users?q=", { cache: "no-store" });
      const data = await response.json();
      if (!active) return;
      if (!response.ok) setMessage(data.error || "Não foi possível carregar os usuários.");
      else { setUsers(data.users); setMessage(""); }
      setLoading(false);
    };
    void request();
    return () => { active = false; };
  }, []);

  const update = async (body: Record<string, string>) => {
    setMessage("");
    const response = await fetch("/api/admin/users", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) { setMessage(data.error || "Não foi possível atualizar."); return; }
    setUsers((items) => items.map((item) => item.id === data.user.id ? { ...item, ...data.user } : item));
    setEditingId(null);
  };

  const remove = async (id: string) => {
    if (!window.confirm("Excluir este usuário permanentemente?")) return;
    const response = await fetch("/api/admin/users", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
    if (!response.ok) { const data = await response.json(); setMessage(data.error || "Não foi possível excluir."); return; }
    setUsers((items) => items.filter((item) => item.id !== id));
  };

  return <div>
    <form onSubmit={(event) => { event.preventDefault(); void load(); }} className="mb-5 flex gap-3"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Pesquisar por nome ou e-mail" className="w-full rounded-xl border border-[#dfe4eb] px-4 py-3 text-sm outline-none focus:border-[#22766c]" /><button className="rounded-xl bg-[#22766c] px-5 text-sm font-semibold text-white">Pesquisar</button></form>
    {message ? <p className="mb-4 rounded-lg bg-[#fff1f1] px-3 py-2.5 text-sm text-[#b13f3f]">{message}</p> : null}
    <div className="overflow-x-auto rounded-2xl border border-[#e7eaf0]"><table className="min-w-full divide-y divide-[#eef0f3] text-left text-sm"><thead className="bg-[#f7f8fa] text-xs uppercase tracking-wide text-[#8a96a6]"><tr><th className="px-5 py-4">Usuário</th><th className="px-5 py-4">Função</th><th className="px-5 py-4">Status</th><th className="px-5 py-4">Cadastro</th><th className="px-5 py-4">Ações</th></tr></thead><tbody className="divide-y divide-[#eef0f3] bg-white">
      {loading ? <tr><td colSpan={5} className="px-5 py-8 text-center text-[#728092]">Carregando usuários...</td></tr> : users.length === 0 ? <tr><td colSpan={5} className="px-5 py-8 text-center text-[#728092]">Nenhum usuário encontrado.</td></tr> : users.map((user) => <tr key={user.id}><td className="px-5 py-4">{editingId === user.id ? <div className="flex min-w-64 gap-2"><input value={editingName} onChange={(event) => setEditingName(event.target.value)} className="w-full rounded-lg border border-[#dfe4eb] px-2 py-1.5" /><button onClick={() => void update({ id: user.id, full_name: editingName })} className="text-xs font-semibold text-[#22766c]">Salvar</button></div> : <><p className="font-medium text-[#17202a]">{user.full_name}</p><p className="mt-1 text-xs text-[#8a96a6]">{user.email}</p></>}</td><td className="px-5 py-4"><select disabled={user.id === currentUserId} value={user.role} onChange={(event) => void update({ id: user.id, role: event.target.value })} className="rounded-lg border border-[#dfe4eb] bg-white px-2 py-1.5 text-xs disabled:opacity-50"><option value="user">Usuário</option><option value="platform_staff">Equipe da plataforma</option><option value="owner">Proprietário</option></select></td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${user.status === "active" ? "bg-[#eef5f4] text-[#22766c]" : "bg-[#fff1f1] text-[#b13f3f]"}`}>{user.status === "active" ? "Ativo" : "Inativo"}</span></td><td className="whitespace-nowrap px-5 py-4 text-[#728092]">{new Date(user.created_at).toLocaleDateString("pt-BR")}</td><td className="px-5 py-4"><div className="flex min-w-40 gap-3 text-xs font-semibold"><button onClick={() => { setEditingId(user.id); setEditingName(user.full_name); }} className="text-[#22766c]">Editar</button>{user.id !== currentUserId ? <><button onClick={() => void update({ id: user.id, status: user.status === "active" ? "inactive" : "active" })} className="text-[#536174]">{user.status === "active" ? "Desativar" : "Ativar"}</button><button onClick={() => void remove(user.id)} className="text-[#b13f3f]">Excluir</button></> : null}</div></td></tr>)}
    </tbody></table></div>
  </div>;
}
