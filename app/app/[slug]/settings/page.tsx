import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/auth/logout-button";
import { TenantSettingsManager } from "@/components/tenant/settings-manager";
import {
  getAuthorizedChildSystems,
  getCurrentAccess,
} from "@/lib/auth/authorization";

export default async function TenantSettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const access = await getCurrentAccess();
  if (!access.user || !access.profile || access.profile.status !== "active")
    redirect("/login");
  const { systems } = await getAuthorizedChildSystems();
  if (!systems.some((system) => system.slug === slug)) redirect(`/app/${slug}`);
  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <Link
              href={`/app/${slug}`}
              className="text-sm font-semibold text-brand"
            >
              ← Sistema
            </Link>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              Ambiente autorizado
            </p>
          </div>
          <LogoutButton />
        </header>
        <TenantSettingsManager slug={slug} />
      </div>
    </main>
  );
}
