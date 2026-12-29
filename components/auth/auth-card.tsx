import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand/brand-logo";

export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="auth">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <BrandLogo />
        </div>
        <section className="card p-7 sm:p-9">
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-foreground">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
          <div className="mt-7">{children}</div>
        </section>
      </div>
    </main>
  );
}
export function FieldError({ message }: { message?: string }) {
  return message ? (
    <p className="mt-1.5 text-xs text-danger">{message}</p>
  ) : null;
}
export function FormAlert({
  message,
  success = false,
}: {
  message?: string;
  success?: boolean;
}) {
  return message ? (
    <p
      role="alert"
      className={`mb-4 rounded-xl px-3 py-2.5 text-sm ${success ? "bg-[#dcfce7] text-[#166534]" : "bg-[#fee2e2] text-[#991b1b]"}`}
    >
      {message}
    </p>
  ) : null;
}
export const inputClass =
  "w-full rounded-xl border border-border bg-surface px-3.5 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-brand focus:ring-4 focus:ring-brand-soft";
export function AuthLinks({ mode }: { mode: "login" | "signup" }) {
  return mode === "login" ? (
    <p className="mt-6 text-center text-sm text-muted">
      Ainda não tem uma conta?{" "}
      <a className="font-semibold text-brand hover:underline" href="/signup">
        Criar conta
      </a>
    </p>
  ) : (
    <p className="mt-6 text-center text-sm text-muted">
      Já tem uma conta?{" "}
      <a className="font-semibold text-brand hover:underline" href="/login">
        Entrar
      </a>
    </p>
  );
}
