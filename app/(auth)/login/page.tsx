"use client";

import { Button } from "@/components/ui/primitives";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { loginSchema, type LoginInput } from "@/schemas/auth";
import {
  AuthCard,
  AuthLinks,
  FieldError,
  FormAlert,
  inputClass,
} from "@/components/auth/auth-card";
import { PasswordField } from "@/components/auth/password-field";

export default function LoginPage() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>();
  const [message, setMessage] = useState("");

  const onSubmit = async (values: LoginInput) => {
    setMessage("");
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) =>
        setError(issue.path[0] as keyof LoginInput, { message: issue.message }),
      );
      return;
    }
    const { error } = await createClient().auth.signInWithPassword(values);
    if (error) {
      setMessage(
        "E-mail ou senha inválidos. Verifique os dados e tente novamente.",
      );
      return;
    }
    window.location.assign("/auth/redirect");
  };

  return (
    <AuthCard
      title="Entrar na plataforma"
      description="Acesse seu espaço de trabalho com segurança."
    >
      <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormAlert message={message} />
        <label className="block text-sm font-medium text-dim">
          E-mail
          <input
            {...register("email")}
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            className={`${inputClass} mt-2`}
          />
          <FieldError message={errors.email?.message} />
        </label>
        <PasswordField
          label="Senha"
          autoComplete="current-password"
          placeholder="Sua senha"
          {...register("password")}
          error={errors.password?.message}
        />
        <div className="flex justify-end">
          <a
            href="/forgot-password"
            className="text-xs font-semibold text-brand hover:underline"
          >
            Esqueci minha senha
          </a>
        </div>
        <Button
          disabled={isSubmitting}
          className="w-full rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Entrando..." : "Entrar"}
        </Button>
      </form>
      <AuthLinks mode="login" />
    </AuthCard>
  );
}
