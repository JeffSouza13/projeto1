"use client";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { profileSchema } from "@/schemas/auth";
import { FieldError, FormAlert, inputClass } from "@/components/auth/auth-card";
export function ProfileForm({ initialName }: { initialName: string }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<{ fullName: string }>({
    defaultValues: { fullName: initialName },
  });
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const onSubmit = async (values: { fullName: string }) => {
    setMessage("");
    setSuccess(false);
    const parsed = profileSchema.safeParse(values);
    if (!parsed.success) {
      setError("fullName", { message: parsed.error.issues[0].message });
      return;
    }
    const { error } = await createClient()
      .from("profiles")
      .update({ full_name: values.fullName.trim() })
      .select()
      .single();
    if (error) {
      setMessage("Não foi possível atualizar seu perfil.");
      return;
    }
    setSuccess(true);
    setMessage("Perfil atualizado com sucesso.");
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-xl space-y-4">
      <FormAlert message={message} success={success} />
      <label className="block text-sm font-medium text-dim">
        Nome completo
        <input {...register("fullName")} className={`${inputClass} mt-2`} />
        <FieldError message={errors.fullName?.message} />
      </label>
      <button
        disabled={isSubmitting}
        className="rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
      >
        {isSubmitting ? "Salvando..." : "Salvar alterações"}
      </button>
    </form>
  );
}
