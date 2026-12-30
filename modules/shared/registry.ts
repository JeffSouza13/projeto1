import type { ModuleKey } from "../core/types";
// Apenas adaptadores efetivamente implementados podem usar a API de registros.
export const recordModules = {
  clients: { table: "tenant_customers", order: "created_at" },
  agenda: { table: "tenant_appointments", order: "starts_at" },
  finance: { table: "tenant_finance_entries", order: "due_on" },
} as const;
export type RecordModuleKey = keyof typeof recordModules;
export function isRecordModule(key: ModuleKey): key is RecordModuleKey {
  return Object.hasOwn(recordModules, key);
}
