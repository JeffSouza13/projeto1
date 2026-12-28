import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LogoutButton } from "@/components/auth/logout-button";
import { getAuthorizedChildSystems, getCurrentAccess } from "@/lib/auth/authorization";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const moduleNames: Record<string, string> = {
  agenda: "Agendamentos",
  clients: "Clientes",
  finance: "Financeiro",
  reports: "Relatórios",
  users: "Usuários",
};

export default async function ChildSystemPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const access = await getCurrentAccess();
  if (!access.user || !access.profile || access.profile.status !== "active") redirect("/login");

  const { systems } = await getAuthorizedChildSystems();
  const system = systems.find((item) => item.slug === slug);
  if (!system) notFound();

  const supabase = await createServerSupabaseClient();
  const [{ data: modules }, { data: settings }] = await Promise.all([
    supabase.from("system_modules").select("module_key, enabled").eq("system_id", system.id).eq("enabled", true).order("module_key"),
    supabase.from("system_settings").select("company_name, primary_color").eq("system_id", system.id).maybeSingle(),
  ]);
  const canManageUsers = access.profile.role === "owner" || access.profile.role === "platform_staff" || system.role === "admin";
  const enabledModules = modules || [];
  const accent = settings?.primary_color || "#22766c";

  return (
    <main className="min-h-screen bg-[#f7f8fa] px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between rounded-2xl border border-[#e7eaf0] bg-white p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a0aab8]">Ambiente do cliente</p>
            <h1 className="mt-2 text-2xl font-semibold text-[#17202a]">{settings?.company_name || system.name}</h1>
            <p className="mt-1 text-sm text-[#728092]">Acesso autorizado para {access.profile.full_name}.</p>
          </div>
          <LogoutButton />
        </header>

        <section className="mt-5 rounded-2xl border border-[#e7eaf0] bg-white p-6" style={{ borderTopColor: accent }}>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a0aab8]">Módulos disponíveis</p>
          {enabledModules.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-[#d9dee7] p-5 text-sm text-[#728092]">Nenhum módulo foi habilitado para este ambiente.</p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {enabledModules.map((module) => (
                <div key={module.module_key} className="rounded-xl border border-[#eef0f3] bg-[#fbfcfd] p-5">
                  <p className="text-sm font-semibold text-[#17202a]">{moduleNames[module.module_key] || module.module_key}</p>
                  <p className="mt-2 text-xs text-[#728092]">Módulo habilitado neste ambiente.</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {canManageUsers ? (
          <Link href={`/app/${slug}/users`} className="mt-4 block rounded-2xl border border-[#e7eaf0] bg-white p-6 transition hover:border-[#22766c]">
            <p className="text-sm font-semibold text-[#17202a]">Usuários do ambiente</p>
            <p className="mt-2 text-sm text-[#728092]">Convide, desative e altere a função dos usuários deste sistema.</p>
          </Link>
        ) : null}
      </div>
    </main>
  );
}
