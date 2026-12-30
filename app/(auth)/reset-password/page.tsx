"use client";
import { Button } from "@/components/ui/primitives";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { resetPasswordSchema, type ResetPasswordInput } from "@/schemas/auth";
import { AuthCard, FormAlert } from "@/components/auth/auth-card";
import { PasswordField } from "@/components/auth/password-field";
export default function ResetPasswordPage() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>();
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const onSubmit = async (values: ResetPasswordInput) => {
    setMessage("");
    setSuccess(false);
    const parsed = resetPasswordSchema.safeParse(values);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) =>
        setError(issue.path[0] as keyof ResetPasswordInput, {
          message: issue.message,
        }),
      );
      return;
    }
    const { error } = await createClient().auth.updateUser({
      password: values.password,
    });
    if (error) {
      setMessage(
        "O link expirou ou não é válido. Solicite uma nova recuperação.",
      );
      return;
    }
    setSuccess(true);
    setMessage(
      "Senha atualizada com sucesso. Você já pode entrar com a nova senha.",
    );
  };
  return (
    <AuthCard
      title="Definir nova senha"
      description="Escolha uma senha forte para proteger sua conta."
    >
      <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormAlert message={message} success={success} />
        <PasswordField
          label="Nova senha"
          autoComplete="new-password"
          placeholder="Mínimo de 8 caracteres"
          {...register("password")}
          error={errors.password?.message}
        />
        <PasswordField
          label="Confirmar nova senha"
          autoComplete="new-password"
          placeholder="Repita sua senha"
          {...register("confirmPassword")}
          error={errors.confirmPassword?.message}
        />
        <Button
          disabled={isSubmitting || success}
          className="w-full rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Atualizando..." : "Atualizar senha"}
        </Button>
      </form>
      {success ? (
        <p className="mt-6 text-center text-sm">
          <a href="/login" className="font-semibold text-brand hover:underline">
            Ir para o login
          </a>
        </p>
      ) : null}
    </AuthCard>
  );
}
