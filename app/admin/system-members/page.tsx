import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentAccess, isPlatformManager } from "@/lib/auth/authorization";
import { SystemMemberManager } from "@/components/admin/system-member-manager";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function SystemMembersPage() {
  const access = await getCurrentAccess();
  if (!access.user) redirect("/login");
  if (!access.profile || !isPlatformManager(access.profile))
    redirect("/dashboard");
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
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground">
              Usuários dos sistemas
            </h1>
            <p className="mt-2 text-sm text-muted">
              Vincule administradores aos ambientes dos clientes.
            </p>
          </div>
          <LogoutButton />
        </header>
        <SystemMemberManager />
      </div>
    </main>
  );
}
