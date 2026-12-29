import { Workspace } from "@/components/layout/topbar";
import { getAuthorizedChildSystems } from "@/lib/auth/authorization";
import { createServerSupabaseClient } from "@/lib/supabase/server";
export default async function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { access, systems } = await getAuthorizedChildSystems();
  const system = systems.find((s) => s.slug === slug);
  if (!system || !access.profile) return children;
  const db = await createServerSupabaseClient();
  const member = system.role === "member";
  const [{ data }, grants, catalog] = await Promise.all([
    db
      .from("system_branding")
      .select("company_name,primary_color,secondary_color,logo_url")
      .eq("system_id", system.id)
      .maybeSingle(),
    member
      ? db
          .from("system_member_permissions")
          .select("permission_id")
          .eq("system_id", system.id)
          .eq("user_id", access.profile.id)
      : null,
    member ? db.from("system_permissions").select("id,key") : null,
  ]);
  const hiddenLinks = member
    ? ["users", "settings"]
        .filter(
          (section) =>
            !catalog?.data?.some(
              (p) =>
                p.key === section + ".view" &&
                grants?.data?.some((g) => g.permission_id === p.id),
            ),
        )
        .map((section) => "/app/" + slug + "/" + section)
    : [];
  if (systems.length < 2 || !system.role)
    hiddenLinks.push("/select-environment");
  const colors: Record<string, string> = {};
  for (const [key, value] of [
    ["--indigo", data?.primary_color],
    ["--teal", data?.secondary_color],
  ] as const) {
    if (value && /^#[a-f0-9]{6}$/i.test(value)) {
      const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(value.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      colors[key] =
        0.2126 * r + 0.7152 * g + 0.0722 * b < 0.18
          ? value
          : "color-mix(in srgb," + value + " 42%, black)";
    }
  }
  return (
    <div style={colors as React.CSSProperties} className="tenant">
      <Workspace
        hiddenLinks={hiddenLinks}
        base={"/app/" + slug}
        name={access.profile.full_name}
        title={data?.company_name || system.name}
        logo={
          data?.logo_url?.startsWith("https://") ? data.logo_url : undefined
        }
      >
        {children}
      </Workspace>
    </div>
  );
}
