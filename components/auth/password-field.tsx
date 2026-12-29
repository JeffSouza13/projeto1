"use client";
import { useState, type InputHTMLAttributes } from "react";
import { FieldError, inputClass } from "@/components/auth/auth-card";
export function PasswordField({
  label,
  error,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="block text-sm font-medium text-dim">
      {label}
      <div className="relative mt-2">
        <input
          {...props}
          type={visible ? "text" : "password"}
          className={`${inputClass} pr-16`}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted"
        >
          {visible ? "Ocultar" : "Mostrar"}
        </button>
      </div>
      <FieldError message={error} />
    </label>
  );
}
