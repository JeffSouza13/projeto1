import { redirect } from "next/navigation";
import { getCurrentAccess } from "@/lib/auth/authorization";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function AccessPendingPage() {
  const access = await getCurrentAccess();
  if (!access.user) redirect("/login");
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f8fa] px-5"><section className="w-full max-w-lg rounded-2xl border border-[#e7eaf0] bg-white p-8 text-center shadow-[0_8px_30px_rgba(23,32,42,0.05)]"><h1 className="text-2xl font-semibold text-[#17202a]">Acesso pendente</h1><p className="mt-3 text-sm leading-6 text-[#728092]">Sua conta está autenticada, mas ainda não possui vínculo com um Sistema Filho.</p><div className="mt-6"><LogoutButton /></div></section></main>;
}
