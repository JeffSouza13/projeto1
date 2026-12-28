import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { LogoutButton } from "@/components/auth/logout-button";

type DashboardStats = { clients: number; systems: number; activeSystems: number; suspendedSystems: number; childUsers: number; staff: number };
export function DashboardShell({ userName, email, createdAt, isAdmin, stats }: { userName: string; email: string; createdAt: string; isAdmin?: boolean; stats?: DashboardStats }) {
  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      <Sidebar isAdmin={isAdmin} />
      <div className="lg:pl-64">
        <Topbar userName={userName} />
        <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-10">
          <section className="mb-8">
            <p className="mb-2 text-sm font-medium text-[#728092]">Visão geral</p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#17202a]">Olá, {userName}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#728092]">
              Seu espaço de trabalho está pronto para receber os próximos módulos da plataforma.
            </p>
          </section>

          {stats ? <section className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[["Clientes", stats.clients], ["Sistemas", stats.systems], ["Sistemas ativos", stats.activeSystems], ["Sistemas suspensos", stats.suspendedSystems], ["Usuários dos sistemas", stats.childUsers], ["Funcionários", stats.staff]].map(([label, value]) => <article key={label} className="rounded-2xl border border-[#e7eaf0] bg-white p-5 shadow-[0_4px_20px_rgba(23,32,42,0.03)]"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a0aab8]">{label}</p><p className="mt-3 text-3xl font-semibold text-[#17202a]">{value}</p></article>)}</section> : null}

          <section className="grid gap-5 md:grid-cols-2">
            <article className="rounded-2xl border border-[#e7eaf0] bg-white p-6 shadow-[0_4px_20px_rgba(23,32,42,0.03)]"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a0aab8]">Minha conta</p><p className="mt-5 text-sm font-medium text-[#536174]">E-mail</p><p className="mt-1 break-all text-sm text-[#728092]">{email}</p><p className="mt-5 text-sm font-medium text-[#536174]">Cadastro</p><p className="mt-1 text-sm text-[#728092]">{new Date(createdAt).toLocaleDateString("pt-BR")}</p><a href="/profile" className="mt-6 inline-block text-sm font-semibold text-[#22766c] hover:underline">Editar perfil →</a></article>
            <article className="rounded-2xl border border-[#e7eaf0] bg-white p-6 shadow-[0_4px_20px_rgba(23,32,42,0.03)]"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a0aab8]">Sessão</p><p className="mt-5 text-sm leading-6 text-[#728092]">Sua sessão está ativa e protegida pelo Supabase Auth.</p><LogoutButton /></article>
          </section>

          <section className="mt-5 rounded-2xl border border-dashed border-[#d9dee7] bg-white/60 p-8 text-center">
            <p className="text-sm font-medium text-[#536174]">Área principal do dashboard</p>
            <p className="mt-2 text-sm text-[#8a96a6]">Módulos de negócio serão adicionados nas próximas etapas.</p>
          </section>
        </main>
      </div>
    </div>
  );
}
