"use client";

import { Check } from "lucide-react";

export type PillVariante = "arredondada" | "quadrada";

const BORDA_POR_VARIANTE: Record<PillVariante, string> = {
  arredondada: "rounded-full",
  quadrada: "rounded-md",
};

const BORDA_CHECK_POR_VARIANTE: Record<PillVariante, string> = {
  arredondada: "rounded-full",
  quadrada: "rounded-sm",
};

export default function Pill({
  label,
  checked,
  onChange,
  variante = "arredondada",
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  variante?: PillVariante;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onChange}
      className={`flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 text-sm font-medium transition-colors ${BORDA_POR_VARIANTE[variante]} ${
        checked
          ? "border-brand bg-brand text-surface"
          : "border-border-subtle bg-muted-bg text-foreground hover:border-brand"
      }`}
    >
      <span
        className={`flex h-4 w-4 shrink-0 items-center justify-center border ${BORDA_CHECK_POR_VARIANTE[variante]} ${
          checked ? "border-surface" : "border-muted-foreground"
        }`}
      >
        {checked && <Check size={10} />}
      </span>
      {label}
    </button>
  );
}
