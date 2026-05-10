import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({
  className = "",
  variant = "primary",
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      "bg-[var(--foreground)] text-white shadow-[0_16px_36px_rgba(21,19,15,0.22)] hover:-translate-y-0.5 hover:bg-[#28231d]",
    secondary:
      "border border-[var(--line)] bg-white/55 text-[var(--foreground)] hover:-translate-y-0.5 hover:bg-white",
    ghost: "text-[var(--muted)] hover:text-[var(--foreground)]",
  };

  return (
    <button
      className={`rounded-full px-5 py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.28em] text-[var(--accent)]">
      {children}
    </p>
  );
}

export function StudioPanel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`studio-card grain rounded-[2rem] p-6 ${className}`}>
      {children}
    </section>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-[var(--line)] bg-white/45 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
      {children}
    </span>
  );
}
