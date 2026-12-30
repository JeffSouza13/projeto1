"use client";

import { Button } from "@/components/ui/primitives";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { signupSchema, type SignupInput } from "@/schemas/auth";
import {
  AuthCard,
  AuthLinks,
  FieldError,
  FormAlert,
  inputClass,
} from "@/components/auth/auth-card";
import { PasswordField } from "@/components/auth/password-field";

export default function SignupPage() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>();
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const onSubmit = async (values: SignupInput) => {
    setMessage("");
    setSuccess(false);
    const parsed = signupSchema.safeParse(values);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) =>
        setError(issue.path[0] as keyof SignupInput, {
          message: issue.message,
        }),
      );
      return;
    }
    const { data, error } = await createClient().auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: { full_name: values.fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/auth/redirect`,
      },
    });
    if (error) {
      setMessage(
        error.message.toLowerCase().includes("already")
          ? "Este e-mail já está cadastrado."
          : "Não foi possível criar sua conta. Tente novamente.",
      );
      return;
    }
    setSuccess(true);
    setMessage(
      data.session
        ? "Conta criada. Redirecionando..."
        : "Conta criada. Verifique seu e-mail para confirmar o acesso.",
    );
    if (data.session) window.location.assign("/auth/redirect");
  };

  return (
    <AuthCard
      title="Criar sua conta"
      description="Comece a configurar seu espaço de trabalho."
    >
      <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormAlert message={message} success={success} />
        <label className="block text-sm font-medium text-dim">
          Nome completo
          <input
            {...register("fullName")}
            placeholder="Seu nome"
            className={`${inputClass} mt-2`}
          />
          <FieldError message={errors.fullName?.message} />
        </label>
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
          autoComplete="new-password"
          placeholder="Mínimo de 8 caracteres"
          {...register("password")}
          error={errors.password?.message}
        />
        <PasswordField
          label="Confirmar senha"
          autoComplete="new-password"
          placeholder="Repita sua senha"
          {...register("confirmPassword")}
          error={errors.confirmPassword?.message}
        />
        <Button
          disabled={isSubmitting}
          className="mt-2 w-full rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Criando conta..." : "Criar conta"}
        </Button>
      </form>
      <AuthLinks mode="signup" />
      <p className="mt-5 text-center text-xs text-muted">
        Ao continuar, você receberá um e-mail de confirmação conforme a
        configuração do projeto.
      </p>
    </AuthCard>
  );
}
