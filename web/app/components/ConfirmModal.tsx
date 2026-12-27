"use client";

import { X, type LucideIcon } from "lucide-react";
import Button from "@/app/components/Button";

export default function ConfirmModal({
  title,
  message,
  loading = false,
  icon,
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  loading?: boolean;
  icon?: LucideIcon;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-border-subtle bg-background p-6 shadow-xl"
      >
        <h2 className="text-lg font-bold text-foreground">{title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>

        <div className="mt-6 flex justify-end gap-2">
          <Button
            variant="ghost"
            icon={X}
            onClick={onClose}
            disabled={loading}
            className="font-semibold"
          >
            Cancelar
          </Button>
          <Button
            variant="danger"
            icon={icon}
            onClick={onConfirm}
            loading={loading}
            className="!text-white !bg-red-500 hover:!bg-red-600"
          >
            Confirmar
          </Button>
        </div>
      </div>
    </div>
  );
}
