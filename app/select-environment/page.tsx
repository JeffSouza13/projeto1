import { BrandLogo } from "@/components/brand/brand-logo";
import { redirect } from "next/navigation";
import {
  getAuthorizedChildSystems,
  isPlatformManager,
} from "@/lib/auth/authorization";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function SelectEnvironmentPage() {
  const { access, systems } = await getAuthorizedChildSystems();
  if (!access.user || !access.profile) redirect("/login");
  if (isPlatformManager(access.profile)) redirect("/dashboard");
  if (systems.length === 0) redirect("/access-pending");
  if (systems.length === 1) redirect(`/app/${systems[0].slug}`);
  return (
    <main className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex justify-center">
          <BrandLogo />
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-muted">Acesso autorizado</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
              Escolha o ambiente
            </h1>
            <p className="mt-2 text-sm text-muted">
              Selecione um Sistema Filho para continuar.
            </p>
          </div>
          <LogoutButton />
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {systems.map((system) => (
            <a
              key={system.id}
              href={`/app/${system.slug}`}
              className="rounded-2xl border border-border bg-surface p-6 shadow-card transition hover:border-brand hover:shadow-md"
            >
              <p className="text-lg font-semibold text-foreground">
                {system.name}
              </p>
              <p className="mt-2 text-sm text-muted">Acessar ambiente</p>
            </a>
          ))}
        </div>
      </div>
    </main>
  );
}
