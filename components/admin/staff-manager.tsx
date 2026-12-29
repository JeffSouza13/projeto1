"use client";
import { useTable, Status } from "@/components/ui/table";

import { useEffect, useState } from "react";

type Staff = {
  id: string;
  full_name: string;
  email: string;
  status: "active" | "inactive";
  created_at: string;
};
type Permission = { id: string; key: string; name: string };
type Assignment = { user_id: string; permission_id: string };

export function StaffManager() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [form, setForm] = useState({ full_name: "", email: "" });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const load = async () => {
    const response = await fetch("/api/admin/staff", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok)
      setMessage(data.error || "Não foi possível carregar os funcionários.");
    else {
      setStaff(data.staff);
      setPermissions(data.permissions);
      setAssignments(data.assignments);
    }
    setLoading(false);
  };
  useEffect(() => {
    let active = true;
    const request = async () => {
      const response = await fetch("/api/admin/staff", { cache: "no-store" });
      const data = await response.json();
      if (!active) return;
      if (!response.ok)
        setMessage(data.error || "Não foi possível carregar os funcionários.");
      else {
        setStaff(data.staff);
        setPermissions(data.permissions);
        setAssignments(data.assignments);
      }
      setLoading(false);
    };
    void request();
    return () => {
      active = false;
    };
  }, []);
  const action = async (body: Record<string, unknown>) => {
    setSaving(true);
    setMessage("");
    const response = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok)
      setMessage(data.error || "Não foi possível concluir a operação.");
    else await load();
    setSaving(false);
  };
  const invite = async (event: React.FormEvent) => {
    event.preventDefault();
    await action({ action: "invite", ...form });
    if (!message) setForm({ full_name: "", email: "" });
  };
  const hasPermission = (userId: string, permissionId: string) =>
    assignments.some(
      (assignment) =>
        assignment.user_id === userId &&
        assignment.permission_id === permissionId,
    );
  const table = useTable(staff, true);
  return (
    <div className="space-y-6">
      <form
        onSubmit={invite}
        className="grid gap-3 rounded-2xl border border-border bg-surface p-6 shadow-card sm:grid-cols-[1fr_1fr_auto]"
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
          E-mail do funcionário
          <input
            required
            type="email"
            value={form.email}
            onChange={(event) =>
              setForm({ ...form, email: event.target.value })
            }
            aria-label="E-mail do funcionário"
            placeholder="E-mail do funcionário"
            className="rounded-xl border border-border px-3.5 py-3 text-sm outline-none focus:border-brand"
          />
        </label>
        <button
          disabled={saving}
          className="rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? "Enviando..." : "Enviar convite"}
        </button>
      </form>
      {message ? (
        <p
          role="status"
          className="rounded-lg bg-error-bg px-3 py-2.5 text-sm text-danger"
        >
          {message}
        </p>
      ) : null}
      {table.controls}
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="min-w-full divide-y divide-border text-left text-sm">
          <thead className="bg-background text-xs uppercase text-muted">
            <tr>
              <th className="px-5 py-4">Funcionário</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Permissões</th>
              <th className="px-5 py-4">Cadastro</th>
              <th className="px-5 py-4">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted">
                  Carregando...
                </td>
              </tr>
            ) : table.visible.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted">
                  Nenhum funcionário cadastrado.
                </td>
              </tr>
            ) : (
              table.visible.map((member) => (
                <tr key={member.id}>
                  <td className="px-5 py-4">
                    <p className="font-medium text-foreground">
                      {member.full_name}
                    </p>
                    <p className="mt-1 text-xs text-muted">{member.email}</p>
                  </td>
                  <td className="px-5 py-4">
                    <Status value={member.status} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex max-w-md flex-wrap gap-2">
                      {permissions.map((permission) => (
                        <label
                          key={permission.id}
                          className="flex items-center gap-1.5 text-xs text-dim"
                        >
                          <input
                            type="checkbox"
                            checked={hasPermission(member.id, permission.id)}
                            onChange={(event) =>
                              void action({
                                action: "permission",
                                user_id: member.id,
                                permission_key: permission.key,
                                enabled: event.target.checked,
                              })
                            }
                          />
                          {permission.name}
                        </label>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-muted">
                    {new Date(member.created_at).toLocaleDateString("pt-BR")}
                  </td>
                  <td className="px-5 py-4">
                    <button
                      disabled={saving}
                      onClick={() =>
                        void action({
                          action: "status",
                          user_id: member.id,
                          status:
                            member.status === "active" ? "inactive" : "active",
                        })
                      }
                      className="text-xs font-semibold text-dim"
                    >
                      {member.status === "active" ? "Desativar" : "Reativar"}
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
