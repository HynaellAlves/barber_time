"use client";

import { createContext, useContext } from "react";

export type TableVariante = "tabela" | "lista";

const TableContext = createContext<TableVariante>("tabela");

export function useTableVariante() {
  return useContext(TableContext);
}

export default function Table({
  variante = "tabela",
  headers,
  children,
}: {
  variante?: TableVariante;
  headers?: string[];
  children: React.ReactNode;
}) {
  return (
    <TableContext.Provider value={variante}>
      {variante === "lista" ? (
        <div className="flex flex-col gap-2">{children}</div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border-subtle">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border-subtle bg-muted-bg text-xs uppercase tracking-wide text-muted-foreground">
                {headers?.map((header) => (
                  <th key={header} className="px-5 py-3 font-medium">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{children}</tbody>
          </table>
        </div>
      )}
    </TableContext.Provider>
  );
}
