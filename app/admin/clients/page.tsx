import { redirect } from "next/navigation";
import { getCurrentAccess, isPlatformManager } from "@/lib/auth/authorization";
import { ClientsManager } from "@/components/admin/clients-manager";

export default async function ClientsPage() {
  const access = await getCurrentAccess();
  if (!access.user) redirect("/login");
  if (!access.profile || !isPlatformManager(access.profile)) redirect("/dashboard");
  return <main className="min-h-screen bg-background px-4 py-6 sm:px-8 lg:px-10"><div className="mx-auto max-w-[1440px]"><ClientsManager /></div></main>;
}
