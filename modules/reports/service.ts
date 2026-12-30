import { getTenantModuleAccess } from "@/lib/auth/tenant-module-access";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Cada indicador exige também o módulo e a permissão de sua fonte.
export async function readModuleSummary(slug: string, systemId: string) {
  const db = await createServerSupabaseClient();
  const summary: Record<string, number> = {};
  const sources = [
    ["clients", "tenant_customers", "active_customers"],
    ["agenda", "tenant_appointments", "appointments"],
    ["finance", "tenant_finance_entries", "pending_finance_entries"],
  ] as const;
  for (const [key, table, indicator] of sources) {
    const auth = await getTenantModuleAccess(slug, key);
    if (!auth.allowed || auth.system?.id !== systemId) continue;
    let query = db.from(table).select("id", { count: "exact", head: true }).eq("system_id", systemId);
    if (key === "clients") query = query.eq("status", "active");
    if (key === "finance") query = query.eq("status", "pending");
    const result = await query;
    if (result.error) return null;
    summary[indicator] = result.count ?? 0;
    if (key === "agenda") {
      const upcoming = await db.from(table).select("id", { count: "exact", head: true }).eq("system_id", systemId).eq("status", "scheduled").gte("starts_at", new Date().toISOString());
      if (upcoming.error) return null;
      summary.upcoming_appointments = upcoming.count ?? 0;
    }
  }
  return summary;
}
