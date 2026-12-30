"use client";
import { Button } from "@/components/ui/primitives";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { emailSchema, type EmailInput } from "@/schemas/auth";
import {
  AuthCard,
  FieldError,
  FormAlert,
  inputClass,
} from "@/components/auth/auth-card";
export default function ForgotPasswordPage() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EmailInput>();
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const onSubmit = async (values: EmailInput) => {
    setMessage("");
    setSuccess(false);
    const parsed = emailSchema.safeParse(values);
    if (!parsed.success) {
      setError("email", { message: parsed.error.issues[0].message });
      return;
    }
    const { error } = await createClient().auth.resetPasswordForEmail(
      values.email,
      {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      },
    );
    if (error) {
      setMessage("Não foi possível enviar o e-mail. Tente novamente.");
      return;
    }
    setSuccess(true);
    setMessage(
      "Se o e-mail estiver cadastrado, você receberá as instruções de recuperação.",
    );
  };
  return (
    <AuthCard
      title="Recuperar senha"
      description="Informe seu e-mail para receber um link seguro de recuperação."
    >
      <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormAlert message={message} success={success} />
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
        <Button
          disabled={isSubmitting}
          className="w-full rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Enviando..." : "Enviar instruções"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm">
        <a href="/login" className="font-semibold text-brand hover:underline">
          Voltar para o login
        </a>
      </p>
    </AuthCard>
  );
}
