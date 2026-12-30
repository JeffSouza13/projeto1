export const tenantModuleCatalog = [
  { key: "agenda", name: "Agendamentos", description: "Organize a agenda do estabelecimento.", route: "agenda", category: "operation", icon: "CalendarDays", status: "available", order: 10, viewPermission: "agenda.view", managePermission: "agenda.manage" },
  { key: "clients", name: "Clientes", description: "Gerencie os clientes deste estabelecimento.", route: "clients", category: "operation", icon: "ContactRound", status: "available", order: 20, viewPermission: "clients.view", managePermission: "clients.manage" },
  { key: "finance", name: "Financeiro", description: "Acompanhe receitas e despesas do ambiente.", route: "finance", category: "operation", icon: "WalletCards", status: "available", order: 30, viewPermission: "finance.view", managePermission: "finance.manage" },
  { key: "reports", name: "Relatórios", description: "Consulte indicadores calculados com os dados deste ambiente.", route: "reports", category: "operation", icon: "ChartNoAxesCombined", status: "available", order: 40, viewPermission: "reports.view" },
  { key: "users", name: "Usuários", description: "Gerencie os acessos vinculados a este ambiente.", route: "users", category: "operation", icon: "UsersRound", status: "available", order: 50, viewPermission: "users.view", managePermission: "users.manage" },
] as const;

export type TenantModuleKey = (typeof tenantModuleCatalog)[number]["key"];
export type TenantModuleStatus = "available" | "development" | "unavailable";
export type TenantNavigationModule = { key: TenantModuleKey; name: string; route: string; icon: string; order: number };

export function getTenantModule(key: string) {
  return tenantModuleCatalog.find((module) => module.key === key && module.status === "available");
}
