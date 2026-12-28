import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LogoutButton } from "@/components/auth/logout-button";
import { getAuthorizedChildSystems, getCurrentAccess } from "@/lib/auth/authorization";

export default async function ChildSystemPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const access = await getCurrentAccess();
  if (!access.user || !access.profile || access.profile.status !== "active") redirect("/login");

  const { systems } = await getAuthorizedChildSystems();
  const system = systems.find((item) => item.slug === slug);
  if (!system) notFound();

  const canManageUsers = access.profile.role === "owner" || access.profile.role === "platform_staff" || system.role === "admin";

  return (
    <main className="min-h-screen bg-[#f7f8fa] px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between rounded-2xl border border-[#e7eaf0] bg-white p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a0aab8]">Sistema Filho</p>
            <h1 className="mt-2 text-2xl font-semibold text-[#17202a]">{system.name}</h1>
            <p className="mt-1 text-sm text-[#728092]">Ambiente autorizado para {access.profile.full_name}.</p>
          </div>
          <LogoutButton />
        </header>
        <section className="mt-5 grid gap-4 sm:grid-cols-2">
          {canManageUsers ? (
            <Link href={`/app/${slug}/users`} className="rounded-2xl border border-[#e7eaf0] bg-white p-6 transition hover:border-[#22766c]">
              <p className="text-sm font-semibold text-[#17202a]">Usuários do ambiente</p>
              <p className="mt-2 text-sm text-[#728092]">Convide, desative e altere a função dos usuários deste sistema.</p>
            </Link>
          ) : null}
          <div className="rounded-2xl border border-dashed border-[#d9dee7] bg-white/60 p-6">
            <p className="text-sm font-medium text-[#536174]">Área do Sistema Filho</p>
            <p className="mt-2 text-sm text-[#8a96a6]">Os módulos deste ambiente serão adicionados nas próximas etapas.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
