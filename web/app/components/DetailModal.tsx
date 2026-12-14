"use client";

import { X } from "lucide-react";

export type Campo = {
  label: string;
  valor: React.ReactNode;
};

export default function DetailModal({
  titulo,
  campos,
  onClose,
}: {
  titulo: string;
  campos: Campo[];
  onClose: () => void;
}) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-border-subtle bg-background p-6 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground">{titulo}</h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-red-500"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {campos.map((campo) => (
            <div key={campo.label} className="flex flex-col gap-0.5">
              <span className="text-xs font-medium text-muted-foreground">{campo.label}</span>
              <div className="text-sm text-foreground">{campo.valor}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
