import { BrandLogo } from "@/components/brand/brand-logo";
import { redirect } from "next/navigation";
import { getCurrentAccess } from "@/lib/auth/authorization";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function AccessPendingPage() {
  const access = await getCurrentAccess();
  if (!access.user) redirect("/login");
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5">
      <section className="w-full max-w-lg rounded-2xl border border-border bg-surface p-8 text-center shadow-card">
        <div className="mb-6 flex justify-center">
          <BrandLogo />
        </div>
        <h1 className="text-2xl font-semibold text-foreground">
          Acesso pendente
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Sua conta está autenticada, mas ainda não possui vínculo com um
          Sistema Filho.
        </p>
        <div className="mt-6">
          <LogoutButton />
        </div>
      </section>
    </main>
  );
}
