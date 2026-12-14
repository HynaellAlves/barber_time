"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Check, X, AlertTriangle, Info } from "lucide-react";

type ToastVariant = "success" | "error" | "info";

type ToastItem = {
  id: number;
  mensagem: string;
  variant: ToastVariant;
};

type ToastContextValue = {
  toast: (mensagem: string, variant?: ToastVariant) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const ICONE_POR_VARIANT: Record<ToastVariant, React.ElementType> = {
  success: Check,
  error: AlertTriangle,
  info: Info,
};

const COR_ICONE_POR_VARIANT: Record<ToastVariant, string> = {
  success: "bg-brand/20 text-brand",
  error: "bg-red-500/20 text-red-500",
  info: "bg-blue-500/20 text-blue-400",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const proximoId = useRef(0);

  const remover = useCallback((id: number) => {
    setToasts((atual) => atual.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (mensagem: string, variant: ToastVariant = "success") => {
      const id = proximoId.current++;
      setToasts((atual) => [...atual, { id, mensagem, variant }]);
      setTimeout(() => remover(id), 4000);
    },
    [remover],
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-6 left-1/2 z-[200] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4">
        {toasts.map((t) => {
          const Icone = ICONE_POR_VARIANT[t.variant];
          return (
            <div
              key={t.id}
              className="pointer-events-auto flex items-center gap-3 rounded-xl border border-surface-border bg-surface px-4 py-3 shadow-xl"
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${COR_ICONE_POR_VARIANT[t.variant]}`}
              >
                <Icone size={16} strokeWidth={2.5} />
              </span>
              <p className="flex-1 text-sm text-white">{t.mensagem}</p>
              <button
                onClick={() => remover(t.id)}
                aria-label="Fechar"
                className="shrink-0 text-white/50 transition-colors hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast deve ser usado dentro de ToastProvider");
  }
  return ctx;
}
