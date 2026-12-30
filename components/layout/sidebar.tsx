import Link from "next/link";
import { BrandLogo } from "@/components/brand/brand-logo";
import { LogoutButton } from "@/components/auth/logout-button";
import {
  LayoutDashboard,
  Building2,
  Layers,
  Users,
  ShieldCheck,
  History,
  UserRound,
  Settings,
  Contact,
  ArrowLeftRight,
  CalendarDays,
  ContactRound,
  WalletCards,
  ChartNoAxesCombined,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { TenantNavigationModule } from "@/lib/tenant-modules";
export function navigation(admin: boolean, base: string, tenantModules: TenantNavigationModule[] = [], showSettings = true, showEnvironments = false) {
  const items = [
    { href: base || "/dashboard", label: "Visão geral", Icon: LayoutDashboard },
  ];
  if (admin && !base)
    items.push(
      ...[
        { href: "/admin/clients", label: "Clientes", Icon: Building2 },
        { href: "/admin/systems", label: "Sistemas", Icon: Layers },
        { href: "/admin/system-members", label: "Vínculos", Icon: Contact },
        { href: "/admin/staff", label: "Funcionários", Icon: Users },
        { href: "/admin/users", label: "Usuários", Icon: ShieldCheck },
        { href: "/admin/audit-logs", label: "Auditoria", Icon: History },
      ],
    );
  if (base)
    items.push(
      { href: base + "/users", label: "Usuários", Icon: Users },
      { href: base + "/settings", label: "Configurações", Icon: Settings },
      { href: "/select-environment", label: "Ambientes", Icon: ArrowLeftRight },
    );
  items.push({ href: "/profile", label: "Meu perfil", Icon: UserRound });
  if (!base) return items;
  const icons: Record<string, LucideIcon> = { CalendarDays, ContactRound, WalletCards, ChartNoAxesCombined, UsersRound };
  const moduleItems = tenantModules.map((module) => ({
    href: module.key === "users" ? `${base}/${module.route}` : `${base}?module=${module.route}`,
    label: module.name,
    Icon: icons[module.icon] || Layers,
  }));
  const settings = items.find((item) => item.href === `${base}/settings`);
  const environments = items.find((item) => item.href === "/select-environment");
  const profile = items.find((item) => item.href === "/profile");
  return [items[0], ...moduleItems, ...(showSettings && settings ? [settings] : []), ...(showEnvironments && environments ? [environments] : []), ...(profile ? [profile] : [])];
}
export function Sidebar({
  items,
  path,
  close,
}: {
  items: ReturnType<typeof navigation>;
  path: string;
  close: () => void;
}) {
  return (
    <div className="flex h-full flex-col gap-7 overflow-auto p-5">
      <Link href={items[0].href} onClick={close}>
        <BrandLogo />
      </Link>
      <nav aria-label="Principal" className="space-y-1">
        {items.map(({ href, label, Icon }, i) => (
          <div key={href}>
            {(i === 0 || (!items.some((item) => item.href.startsWith("/app/")) && i === 3) || href === "/profile") && (
              <p className="eyebrow px-3 pt-5 pb-2">
                {i === 0
                  ? "Operação"
                  : href === "/profile"
                    ? "Conta"
                    : "Administração"}
              </p>
            )}
            <Link
              aria-current={path === href ? "page" : undefined}
              onClick={close}
              href={href}
              className="navlink"
            >
              <Icon size={18} />
              {label}
            </Link>
          </div>
        ))}
      </nav>
      <div className="mt-auto border-t pt-4 flex justify-between text-sm">
        <span>Núcleo</span>
        <LogoutButton />
      </div>
    </div>
  );
}
