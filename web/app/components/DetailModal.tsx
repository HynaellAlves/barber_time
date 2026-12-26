"use client";

import { useState } from "react";
import { X, type LucideIcon } from "lucide-react";

export type Field = {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
};

export default function DetailModal({
  title,
  titleIcon: TitleIcon,
  fields,
  actions,
  editContent,
  onClose,
}: {
  title: string;
  titleIcon?: LucideIcon;
  fields: Field[];
  actions?: (enterEdit: () => void) => React.ReactNode;
  editContent?: (exitEdit: () => void) => React.ReactNode;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState(false);

  function close() {
    setEditing(false);
    onClose();
  }

  return (
    <div
      onClick={close}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-border-subtle bg-background p-6 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
            {TitleIcon && <TitleIcon size={18} />}
            {title}
          </h2>
          <button
            onClick={close}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-red-500"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        {editing && editContent ? (
          editContent(() => setEditing(false))
        ) : (
          <>
            <div className="flex flex-col gap-3">
              {fields.map((field) => (
                <div key={field.label} className="flex flex-col gap-0.5">
                  <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    {field.icon && <field.icon size={12} />}
                    {field.label}
                  </span>
                  <div className="text-sm text-foreground">{field.value}</div>
                </div>
              ))}
            </div>

            {actions && (
              <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-border-subtle pt-4">
                {actions(() => setEditing(true))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
