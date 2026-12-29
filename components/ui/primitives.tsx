import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from "react";

export function Surface({
  children,
  className = "",
  ...props
}: HTMLAttributes<HTMLElement> & { children: ReactNode }) {
  return (
    <section
      className={`rounded-2xl border border-[var(--border)] bg-surface shadow-[var(--shadow-card)] ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}
export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "icon" | "danger";
}) {
  const styles = {
    icon: "icon",
    primary: "bg-brand text-white hover:bg-brand-hover",
    secondary:
      "border border-[var(--border)] bg-surface text-foreground hover:bg-subtle",
    ghost: "text-muted hover:bg-subtle",
    danger: "bg-danger text-white hover:bg-[#991b1b]",
  };
  return (
    <button
      className={`inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
export function Input({
  label,
  error,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <input
        aria-invalid={!!error}
        className={`mt-2 w-full rounded-xl border border-[var(--border)] bg-surface px-3.5 py-3 text-sm text-foreground placeholder:text-muted outline-none transition focus:border-brand focus:ring-4 focus:ring-brand-soft ${className}`}
        {...props}
      />
      {error ? (
        <span className="mt-1.5 block text-xs text-danger">{error}</span>
      ) : null}
    </label>
  );
}
export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "success" | "warning" | "danger" | "info" | "neutral";
}) {
  const styles = {
    success: "bg-[#dcfce7] text-[#166534]",
    warning: "bg-[#fef3c7] text-[#92400e]",
    danger: "bg-[#fee2e2] text-[#991b1b]",
    info: "bg-[#dbeafe] text-[#1d4ed8]",
    neutral: "bg-subtle text-[#475569]",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[tone]}`}
    >
      {children}
    </span>
  );
}
