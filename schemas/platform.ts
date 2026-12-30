import { z } from "zod";

export const clientSchema = z.object({
  company_name: z.string().trim().min(2, "Informe o nome da empresa."),
  responsible_name: z.string().trim().min(2, "Informe o responsável."),
  email: z.string().trim().email("Informe um e-mail válido."),
  phone: z.string().trim().optional(),
  document: z.string().trim().optional(),
  address: z.string().trim().optional(),
  trade_name: z.string().trim().optional(),
  person_type: z.enum(["individual", "company"]).optional(),
  segment: z.string().trim().optional(),
  whatsapp: z.string().trim().optional(),
  postal_code: z.string().trim().optional(),
  street: z.string().trim().optional(),
  address_number: z.string().trim().optional(),
  complement: z.string().trim().optional(),
  district: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().length(2).optional().or(z.literal("")),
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

export const clientProvisionSchema = clientSchema.pick({
  company_name: true,
  responsible_name: true,
  email: true,
  phone: true,
  document: true,
  notes: true,
}).extend({
  password: z.string().min(12, "Use uma senha inicial com pelo menos 12 caracteres."),
  confirm_password: z.string(),
}).refine((values) => values.password === values.confirm_password, {
  path: ["confirm_password"],
  message: "As senhas não correspondem.",
});

export const systemProvisionSchema = systemSchema.pick({
  name: true,
  client_id: true,
  system_type: true,
  description: true,
});
