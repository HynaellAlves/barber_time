"use client";

import { Loader2, type LucideIcon } from "lucide-react";

type ButtonVariant = "primary" | "ghost" | "danger";

const VARIANTE_CLASSNAME: Record<ButtonVariant, string> = {
  primary:
    "flex items-center justify-center gap-1.5 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-surface hover:bg-brand-light",
  ghost:
    "flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted-bg hover:text-foreground",
  danger:
    "flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted-bg hover:text-red-500",
};

type ButtonProps = {
  loading?: boolean;
  variant?: ButtonVariant;
  icon?: LucideIcon;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

export default function Button({
  loading = false,
  variant = "primary",
  icon: Icon,
  className = "",
  disabled,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`cursor-pointer whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${VARIANTE_CLASSNAME[variant]} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 size={18} className="animate-spin" />
      ) : (
        <>
          {Icon && <Icon size={16} />}
          {children}
        </>
      )}
    </button>
  );
}
