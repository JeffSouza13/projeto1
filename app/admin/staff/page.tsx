import { redirect } from "next/navigation";
import { getCurrentAccess, isPlatformManager } from "@/lib/auth/authorization";
import { StaffManager } from "@/components/admin/staff-manager";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function StaffPage() {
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
              Funcionários
            </h1>
            <p className="mt-2 text-sm text-muted">
              Convide funcionários e controle suas permissões no Sistema Pai.
            </p>
          </div>
          <LogoutButton />
        </header>
        <StaffManager />
      </div>
    </main>
  );
}
