import { redirect } from "next/navigation";
import { getCurrentAccess } from "@/lib/auth/authorization";
import { UsersTable } from "@/components/admin/users-table";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function AdminUsersPage() {
  const access = await getCurrentAccess();
  if (!access.user) redirect("/login");
  if (!access.profile || !["owner", "platform_staff"].includes(access.profile.role) || access.profile.status !== "active") redirect("/dashboard");
  return <main className="min-h-screen bg-[#f7f8fa] px-5 py-8 sm:px-8 lg:px-16"><div className="mx-auto max-w-7xl"><div className="mb-8 flex items-center justify-between"><div><a href="/dashboard" className="text-sm font-semibold text-[#22766c]">← Dashboard</a><h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#17202a]">Gerenciar usuários</h1><p className="mt-2 text-sm text-[#728092]">Consulte e administre contas com permissões de administrador.</p></div><LogoutButton /></div><section className="rounded-2xl border border-[#e7eaf0] bg-white p-5 shadow-[0_4px_20px_rgba(23,32,42,0.03)] sm:p-7"><UsersTable currentUserId={access.user.id} /></section></div></main>;
}
