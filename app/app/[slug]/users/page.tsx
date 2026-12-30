import { notFound, redirect } from "next/navigation";
import { getCurrentAccess } from "@/lib/auth/authorization";
import { TenantUsersManager } from "@/components/tenant/users-manager";
import { LogoutButton } from "@/components/auth/logout-button";
import { getTenantModuleAccess } from "@/lib/auth/tenant-module-access";

export default async function TenantUsersPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const access = await getCurrentAccess();
  if (!access.user || !access.profile) redirect("/login");
  const moduleAccess = await getTenantModuleAccess(slug, "users", "view");
  if (!moduleAccess.allowed) notFound();
  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <a
              href={`/app/${slug}`}
              className="text-sm font-semibold text-brand"
            >
              ← Sistema
            </a>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground">
              Usuários
            </h1>
            <p className="mt-2 text-sm text-muted">
              Gerencie os usuários autorizados neste ambiente.
            </p>
          </div>
          <LogoutButton />
        </header>
        <TenantUsersManager key={slug} slug={slug} currentUserId={access.user.id} />
      </div>
    </main>
  );
}
