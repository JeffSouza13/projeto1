import { describe, expect, it } from "vitest";
import { tenantModuleCatalog } from "../../modules/core/catalog";
import { availableNavigation, canUseModule, moduleEnabled } from "../../modules/core/policy";
import { moduleSelectionSchema } from "../../modules/core/schema";
import type { TenantContext } from "../../modules/core/types";
const context = (systemId: string, enabled: string[], permissions: string[] = []): TenantContext => ({
  systemId, userId: "user", role: "member", enabled: new Set(enabled), permissions: new Set(permissions),
});
describe("contratos de módulos", () => {
  it("registra onze módulos únicos, cinco funcionais", () => {
    expect(new Set(tenantModuleCatalog.map(m => m.key)).size).toBe(11);
    expect(tenantModuleCatalog.filter(m => m.status === "available")).toHaveLength(5);
  });
  it("rejeita módulos futuros, desconhecidos e repetidos", () => {
    for (const modules of [["pilates"], ["unknown"], ["users","users"]])
      expect(moduleSelectionSchema.safeParse({ modules }).success).toBe(false);
    expect(moduleSelectionSchema.safeParse({ modules: ["clients","users"] }).success).toBe(true);
    expect(moduleSelectionSchema.safeParse({ modules: [] }).success).toBe(true);
  });
  it("ativa e desativa navegação e acesso sem afetar outro ambiente", () => {
    const a = context("a", ["clients"], ["clients.view"]);
    const b = context("b", ["clients"], ["clients.view"]);
    expect(availableNavigation(a).map(m=>m.key)).toEqual(["clients"]);
    expect(canUseModule(a, "clients")).toBe(true);
    const disabled = { ...a, enabled: new Set<string>() };
    expect(canUseModule(disabled, "clients")).toBe(false);
    expect(availableNavigation(disabled)).toEqual([]);
    expect(canUseModule(b, "clients")).toBe(true);
  });
  it("distingue consulta, edição e administrador", () => {
    const c=context("a",["clients"],["clients.view"]);
    expect(canUseModule(c,"clients","manage")).toBe(false);
    expect(canUseModule({...c,role:"admin"},"clients","manage")).toBe(true);
    expect(canUseModule({...c,role:"admin",enabled:new Set()},"clients")).toBe(false);
    expect(canUseModule({...c,role:"admin"},"patients")).toBe(false);
  });
  it("dependências transitivas, faltantes e ciclos falham de forma fechada", () => {
    const base=tenantModuleCatalog.find(m=>m.key==="clients")!;
    const dependent={...base,key:"agenda" as const, dependencies:["clients" as const]};
    expect(moduleEnabled("agenda",new Set(["agenda"]),[base,dependent])).toBe(false);
    expect(moduleEnabled("agenda",new Set(["agenda","clients"]),[base,dependent])).toBe(true);
    expect(moduleEnabled("agenda",new Set(["agenda","clients"]),[{...base,dependencies:["agenda"]},dependent])).toBe(false);
  });
});
