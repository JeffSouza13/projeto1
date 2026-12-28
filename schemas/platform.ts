import { z } from "zod";

export const clientSchema = z.object({
  company_name: z.string().trim().min(2, "Informe o nome da empresa."),
  responsible_name: z.string().trim().min(2, "Informe o responsável."),
  email: z.string().trim().email("Informe um e-mail válido."),
  phone: z.string().trim().optional(),
  document: z.string().trim().optional(),
  address: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export const systemSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do sistema."),
  client_id: z.string().uuid("Selecione um cliente válido."),
  system_type: z.enum(["physiotherapy", "aesthetics", "beauty_salon", "commercial", "custom"]),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use um identificador em minúsculas e com hífens."),
  description: z.string().trim().optional(),
  access_domain: z.string().trim().optional(),
});
