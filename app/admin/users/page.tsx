import { redirect } from "next/navigation";
import { getCurrentAccess } from "@/lib/auth/authorization";
import { UsersTable } from "@/components/admin/users-table";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function AdminUsersPage() {
  const access = await getCurrentAccess();
  if (!access.user) redirect("/login");
  if (
    !access.profile ||
    !["owner", "platform_staff"].includes(access.profile.role) ||
    access.profile.status !== "active"
  )
    redirect("/dashboard");
  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <a href="/dashboard" className="text-sm font-semibold text-brand">
              ← Dashboard
            </a>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground">
              Gerenciar usuários
            </h1>
            <p className="mt-2 text-sm text-muted">
              Consulte e administre contas com permissões de administrador.
            </p>
          </div>
          <LogoutButton />
        </div>
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-7">
          <UsersTable currentUserId={access.user.id} />
        </section>
      </div>
    </main>
  );
}
