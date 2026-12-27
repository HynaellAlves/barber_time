"use client";

import { useTableVariante } from "./Table";

export default function TableRow({
  onClick,
  className = "",
  children,
}: {
  onClick?: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const variante = useTableVariante();

  if (variante === "lista") {
    const layout = className || "flex items-center justify-between gap-2";
    const classeCard = `rounded-xl border border-border-subtle bg-muted-bg p-3 ${layout}`;

    if (onClick) {
      return (
        <div
          role="button"
          tabIndex={0}
          onClick={onClick}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onClick();
            }
          }}
          className={`group w-full cursor-pointer text-left transition-colors hover:border-brand hover:bg-brand ${classeCard}`}
        >
          {children}
        </div>
      );
    }

    return (
      <div
        className={`group transition-colors hover:border-brand hover:bg-brand ${classeCard}`}
      >
        {children}
      </div>
    );
  }

  return (
    <tr
      onClick={onClick}
      className={`cursor-pointer border-b border-border-subtle bg-background transition-colors last:border-0 hover:bg-muted-bg ${className}`}
    >
      {children}
    </tr>
  );
}
