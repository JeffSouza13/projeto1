import { z } from "zod";
import { tenantModuleCatalog } from "./catalog";
import { moduleEnabled } from "./policy";
export const moduleSelectionSchema = z.object({
  modules: z.array(z.string()).max(tenantModuleCatalog.length),
}).superRefine(({ modules }, context) => {
  const selected = new Set(modules);
  if (selected.size !== modules.length) context.addIssue({ code: "custom", message: "Módulos duplicados." });
  for (const key of modules) {
    if (!moduleEnabled(key, selected)) context.addIssue({ code: "custom", path: ["modules"], message: "Módulo indisponível ou dependência desabilitada." });
  }
});
