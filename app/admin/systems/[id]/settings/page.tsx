import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/auth/logout-button";
import { SystemSettingsManager } from "@/components/admin/system-settings-manager";
import {
  getCurrentAccess,
  requirePlatformPermission,
} from "@/lib/auth/authorization";

export default async function SystemSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const auth = await requirePlatformPermission("systems.update");
  const access = await getCurrentAccess();
  if (!access.user || !access.profile) redirect("/login");
  if (!auth.allowed) redirect("/admin/systems");
  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8 lg:px-16">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <Link
              href="/admin/systems"
              className="text-sm font-semibold text-brand"
            >
              ← Sistemas
            </Link>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              Configuração do ambiente
            </p>
          </div>
          <LogoutButton />
        </header>
        <SystemSettingsManager systemId={id} />
      </div>
    </main>
  );
}
