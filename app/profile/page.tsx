import { BrandLogo } from "@/components/brand/brand-logo";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/profile/profile-form";
import { LogoutButton } from "@/components/auth/logout-button";
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, created_at")
    .eq("id", user.id)
    .maybeSingle();
  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8 lg:px-16">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between">
          <a href="/dashboard" className="text-sm font-semibold text-brand">
            ← Dashboard
          </a>
          <LogoutButton />
        </div>
        <div className="mb-6">
          <BrandLogo />
        </div>
        <section className="rounded-2xl border border-border bg-surface p-7 shadow-card">
          <h1 className="text-2xl font-semibold text-foreground">Meu perfil</h1>
          <p className="mt-2 text-sm text-muted">
            Atualize os dados visíveis no seu espaço de trabalho.
          </p>
          <div className="mt-8 border-t border-border pt-7">
            <ProfileForm
              initialName={
                profile?.full_name || user.user_metadata.full_name || ""
              }
            />
          </div>
          <div className="mt-8 border-t border-border pt-6">
            <p className="text-sm font-medium text-dim">E-mail</p>
            <p className="mt-1 text-sm text-muted">{user.email}</p>
            <p className="mt-5 text-sm font-medium text-dim">
              Data de cadastro
            </p>
            <p className="mt-1 text-sm text-muted">
              {new Date(
                profile?.created_at || user.created_at,
              ).toLocaleDateString("pt-BR")}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
