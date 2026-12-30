import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CalendarDays, ChartNoAxesCombined, ContactRound, WalletCards } from "lucide-react";
import { getAuthorizedChildSystems, getCurrentAccess } from "@/lib/auth/authorization";
import { getTenantModuleAccess } from "@/lib/auth/tenant-module-access";
import { getTenantModule, tenantModuleCatalog, type TenantModuleKey } from "@/lib/tenant-modules";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ModuleWorkspace } from "@/components/tenant/module-workspace";
import { Surface } from "@/components/ui/primitives";

const moduleIcons = { agenda: CalendarDays, clients: ContactRound, finance: WalletCards, reports: ChartNoAxesCombined };

export default async function ChildSystemPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ module?: string }> }) {
  const { slug } = await params;
  const selected = (await searchParams).module;
  const access = await getCurrentAccess();
  if (!access.user || !access.profile || access.profile.status !== "active") redirect("/login");
  const { systems } = await getAuthorizedChildSystems();
  const system = systems.find((item) => item.slug === slug);
  if (!system) notFound();

  if (selected) {
    const definition = getTenantModule(selected);
    if (!definition || definition.key === "users") notFound();
    const moduleAccess = await getTenantModuleAccess(slug, definition.key as TenantModuleKey, "view");
    if (!moduleAccess.allowed) notFound();
    const manage = await getTenantModuleAccess(slug, definition.key as TenantModuleKey, "manage");
    return <ModuleWorkspace slug={slug} module={definition.key as "agenda" | "clients" | "finance" | "reports"} canManage={manage.allowed} />;
  }

  const supabase = await createServerSupabaseClient();
  const { data: settings } = await supabase.from("system_branding").select("company_name,primary_color").eq("system_id", system.id).maybeSingle();
  const modules = await Promise.all(tenantModuleCatalog.filter((module) => module.key !== "users").map(async (module) => ({ module, access: await getTenantModuleAccess(slug, module.key as TenantModuleKey, "view") })));
  const available = modules.filter((item) => item.access.allowed);
  const accent = settings?.primary_color || "#4338CA";
  return <main className="min-h-screen bg-background px-5 py-8 sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="rounded-2xl border border-border bg-surface p-6" style={{ borderTopColor: accent }}><p className="eyebrow text-teal">Ambiente do cliente</p><h1 className="mt-2 text-2xl font-semibold text-foreground">{settings?.company_name || system.name}</h1><p className="mt-2 text-sm text-muted">Olá, {access.profile.full_name}. Este é o ambiente autorizado para sua conta.</p></header>
    <section className="mt-6"><h2 className="text-lg font-semibold text-foreground">Módulos disponíveis</h2>{available.length ? <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{available.map(({ module }) => { const Icon = moduleIcons[module.key as keyof typeof moduleIcons]; return <Link key={module.key} href={`/app/${slug}?module=${module.key}`} className="rounded-2xl border border-border bg-surface p-5 transition hover:border-brand"><span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand"><Icon size={20}/></span><h3 className="mt-4 font-semibold text-foreground">{module.name}</h3><p className="mt-2 text-sm text-muted">{module.description}</p><span className="mt-4 inline-block text-sm font-semibold text-brand">Abrir módulo →</span></Link>; })}</div> : <Surface className="mt-4 border-dashed p-6 text-sm text-muted">Nenhum módulo habilitado e autorizado está disponível neste ambiente.</Surface>}</section>
  </div></main>;
}
