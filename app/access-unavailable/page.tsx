import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/brand/brand-logo";
import { LogoutButton } from "@/components/auth/logout-button";
import { getCurrentAccess } from "@/lib/auth/authorization";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function AccessUnavailablePage({searchParams}:{searchParams:Promise<{system?:string}>}) {
 const access=await getCurrentAccess();if(!access.user)redirect("/login");
 const slug=(await searchParams).system;let name="seu ambiente";
 if(slug){const db=createAdminClient();const {data:membership}=await db.from("child_system_memberships").select("system_id").eq("user_id",access.user.id).eq("status","active");if(!membership?.length)redirect("/access-pending");const {data:system}=await db.from("child_systems").select("name,status").eq("slug",slug).in("id",membership.map(x=>x.system_id)).maybeSingle();if(!system||system.status!=="suspended")redirect("/access-pending");name=system.name;}
 return <main className="grid min-h-screen place-items-center bg-background p-5"><section className="w-full max-w-lg rounded-2xl border border-border bg-surface p-8 text-center shadow-card"><div className="mb-6 flex justify-center"><BrandLogo/></div><h1 className="text-2xl font-semibold text-foreground">Ambiente temporariamente indisponível</h1><p className="mt-3 text-sm leading-6 text-muted">O acesso a {name} está suspenso. Seus dados e vínculos permanecem preservados. Fale com o responsável pela plataforma para obter mais informações.</p><div className="mt-6"><LogoutButton/></div></section></main>;
}
