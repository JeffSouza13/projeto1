export type ModuleKey = "patients" | "professionals" | "services" | "agenda" | "finance" | "pilates" | "records" | "reports" | "clients" | "users" | "inventory";
export type ModuleStatus = "available" | "development" | "unavailable";
export type ModuleDefinition = {
  key: ModuleKey; name: string; description: string; icon: string;
  category: "operation" | "clinical" | "administration"; route: string;
  status: ModuleStatus; dependencies: readonly ModuleKey[];
  viewPermission: string; managePermission?: string; order: number;
};
export type TenantContext = {
  systemId: string; userId: string; role: "admin" | "member";
  enabled: ReadonlySet<string>; permissions: ReadonlySet<string>;
};
