import { redirect } from "next/navigation";
import { getAuthorizedChildSystems, isPlatformManager } from "@/lib/auth/authorization";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function SelectEnvironmentPage() {
  const { access, systems } = await getAuthorizedChildSystems();
  if (!access.user || !access.profile) redirect("/login");
  if (isPlatformManager(access.profile)) redirect("/dashboard");
  if (systems.length === 0) redirect("/access-pending");
  if (systems.length === 1) redirect(`/app/${systems[0].slug}`);
  return <main className="min-h-screen bg-[#f7f8fa] px-5 py-10"><div className="mx-auto max-w-3xl"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-medium text-[#728092]">Acesso autorizado</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#17202a]">Escolha o ambiente</h1><p className="mt-2 text-sm text-[#728092]">Selecione um Sistema Filho para continuar.</p></div><LogoutButton /></div><div className="mt-8 grid gap-4 sm:grid-cols-2">{systems.map((system) => <a key={system.id} href={`/app/${system.slug}`} className="rounded-2xl border border-[#e7eaf0] bg-white p-6 shadow-[0_4px_20px_rgba(23,32,42,0.03)] transition hover:border-[#22766c] hover:shadow-md"><p className="text-lg font-semibold text-[#17202a]">{system.name}</p><p className="mt-2 text-sm text-[#728092]">Acessar ambiente</p></a>)}</div></div></main>;
}
