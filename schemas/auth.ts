import { z } from "zod";

export const passwordSchema = z.string().min(8, "A senha deve ter pelo menos 8 caracteres.").regex(/[A-Z]/, "A senha deve conter uma letra maiúscula.").regex(/[a-z]/, "A senha deve conter uma letra minúscula.").regex(/[0-9]/, "A senha deve conter um número.");
export const signupSchema = z.object({ fullName: z.string().trim().min(3, "Informe seu nome completo."), email: z.string().trim().email("Informe um e-mail válido."), password: passwordSchema, confirmPassword: z.string().min(1, "Confirme sua senha.") }).refine((data) => data.password === data.confirmPassword, { path: ["confirmPassword"], message: "As senhas não coincidem." });
export const loginSchema = z.object({ email: z.string().trim().email("Informe um e-mail válido."), password: z.string().min(1, "Informe sua senha.") });
export const emailSchema = z.object({ email: z.string().trim().email("Informe um e-mail válido.") });
export const resetPasswordSchema = z.object({ password: passwordSchema, confirmPassword: z.string().min(1, "Confirme sua senha.") }).refine((data) => data.password === data.confirmPassword, { path: ["confirmPassword"], message: "As senhas não coincidem." });
export const profileSchema = z.object({ fullName: z.string().trim().min(3, "Informe seu nome completo.") });
export type SignupInput = z.infer<typeof signupSchema>; export type LoginInput = z.infer<typeof loginSchema>; export type EmailInput = z.infer<typeof emailSchema>; export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
