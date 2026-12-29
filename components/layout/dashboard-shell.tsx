import { Workspace } from "./topbar";
import { Surface, StatusBadge } from "@/components/ui/primitives";
import {
  Building2,
  Layers,
  CheckCircle2,
  PauseCircle,
  Contact,
  Users,
  ArrowUpRight,
} from "lucide-react";
type DashboardStats = {
  clients: number;
  systems: number;
  activeSystems: number;
  suspendedSystems: number;
  childUsers: number;
  staff: number;
};
export function DashboardShell({
  userName,
  email,
  createdAt,
  isAdmin,
  stats,
}: {
  userName: string;
  email: string;
  createdAt: string;
  isAdmin?: boolean;
  stats?: DashboardStats;
}) {
  const metrics = stats
    ? ([
        ["Clientes", stats.clients, Building2, "/admin/clients"],
        ["Sistemas", stats.systems, Layers, "/admin/systems"],
        ["Vínculos", stats.childUsers, Contact, "/admin/system-members"],
        ["Funcionários", stats.staff, Users, "/admin/staff"],
        [
          "Sistemas ativos",
          stats.activeSystems,
          CheckCircle2,
          "/admin/systems",
        ],
        [
          "Sistemas suspensos",
          stats.suspendedSystems,
          PauseCircle,
          "/admin/systems",
        ],
      ] as const)
    : [];
  return (
    <Workspace name={userName} admin={isAdmin}>
      <main className="mx-auto max-w-7xl p-5 sm:p-9">
        <p className="eyebrow mb-2 text-teal">Visão geral</p>
        <h1>Olá, {userName}</h1>
        {stats && (
          <div className="my-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {metrics.map(([label, count, Icon, url]) => (
              <a
                key={label}
                href={url}
                className="card group p-5 hover:border-brand"
              >
                <div className="flex items-center gap-3 text-sm font-medium">
                  <span className="rounded-xl bg-brand-soft p-2 text-brand">
                    <Icon size={19} />
                  </span>
                  {label}
                  <ArrowUpRight
                    className="ml-auto text-muted group-hover:text-brand"
                    size={16}
                  />
                </div>
                <strong className="mt-4 block text-3xl tabular-nums">
                  {count}
                </strong>
              </a>
            ))}
          </div>
        )}
        <Surface className="mt-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2>Minha conta</h2>
            <StatusBadge tone="success">Sessão ativa</StatusBadge>
          </div>
          <div className="mt-5 flex flex-wrap justify-between gap-4 border-t pt-5 text-sm">
            <span className="break-all">{email}</span>
            <span>
              Cadastro em {new Date(createdAt).toLocaleDateString("pt-BR")}
            </span>
            <a href="/profile" className="font-semibold text-brand">
              Editar perfil →
            </a>
          </div>
        </Surface>
      </main>
    </Workspace>
  );
}
