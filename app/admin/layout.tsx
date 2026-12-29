import { Workspace } from "@/components/layout/topbar";
import { getCurrentAccess, isPlatformManager } from "@/lib/auth/authorization";
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await getCurrentAccess();
  return (
    <Workspace
      name={profile?.full_name ?? ""}
      admin={isPlatformManager(profile)}
    >
      {children}
    </Workspace>
  );
}
