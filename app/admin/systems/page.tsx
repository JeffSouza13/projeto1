import { redirect } from "next/navigation";
import { getCurrentAccess, isPlatformManager } from "@/lib/auth/authorization";
import { SystemsManager } from "@/components/admin/systems-manager";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function SystemsPage() {
  const access = await getCurrentAccess();
  if (!access.user) redirect("/login");
  if (!access.profile || !isPlatformManager(access.profile))
    redirect("/dashboard");
  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <a href="/dashboard" className="text-sm font-semibold text-brand">
              ← Dashboard
            </a>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground">
              Sistemas
            </h1>
            <p className="mt-2 text-sm text-muted">
              Crie e gerencie ambientes lógicos para seus clientes.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="/admin/system-members"
              className="text-sm font-semibold text-brand"
            >
              Usuários dos sistemas
            </a>
            <LogoutButton />
          </div>
        </header>
        <SystemsManager />
      </div>
    </main>
  );
}
