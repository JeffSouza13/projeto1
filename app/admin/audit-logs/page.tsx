import Link from "next/link";
import { redirect } from "next/navigation";
import { AuditLogsTable } from "@/components/admin/audit-logs-table";
import { LogoutButton } from "@/components/auth/logout-button";
import {
  getCurrentAccess,
  requirePlatformPermission,
} from "@/lib/auth/authorization";

export default async function AuditLogsPage() {
  const auth = await requirePlatformPermission("systems.view");
  const access = await getCurrentAccess();
  if (!access.user || !access.profile) redirect("/login");
  if (!auth.allowed) redirect("/dashboard");
  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <Link
              href="/dashboard"
              className="text-sm font-semibold text-brand"
            >
              ← Dashboard
            </Link>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground">
              Auditoria
            </h1>
            <p className="mt-2 text-sm text-muted">
              Histórico das alterações administrativas da plataforma.
            </p>
          </div>
          <LogoutButton />
        </header>
        <AuditLogsTable />
      </div>
    </main>
  );
}
