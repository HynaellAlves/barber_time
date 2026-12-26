"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import Badge from "@/app/components/Badge";
import AuditDetailModal from "./AuditDetailModal";

export type AuditRecord = {
  id: string;
  entity: string;
  entityId: string;
  action: string;
  userEmail: string;
  payload: unknown;
  createdAt: string;
};

export function formatDate(iso: string) {
  return new Date(iso).toLocaleString("pt-BR");
}

export function actionVariant(action: string): "success" | "info" | "danger" | "neutral" {
  if (action === "CREATE") return "success";
  if (action === "UPDATE") return "info";
  if (action === "DELETE") return "danger";
  return "neutral";
}

export default function AuditTable({ records }: { records: AuditRecord[] }) {
  const [selected, setSelected] = useState<AuditRecord | null>(null);

  return (
    <>
      <Table headers={["Data/Hora", "Usuário", "Entidade", "Ação"]}>
        {records.map((record) => (
          <TableRow key={record.id} onClick={() => setSelected(record)}>
            <td className="px-5 py-4 text-muted-foreground">{formatDate(record.createdAt)}</td>
            <td className="px-5 py-4 font-medium text-foreground">{record.userEmail}</td>
            <td className="px-5 py-4 text-muted-foreground">{record.entity}</td>
            <td className="px-5 py-4">
              <Badge variant={actionVariant(record.action)}>{record.action}</Badge>
            </td>
          </TableRow>
        ))}
        {records.length === 0 && (
          <tr>
            <td colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
              Nenhum registro de auditoria ainda.
            </td>
          </tr>
        )}
      </Table>

      {selected && <AuditDetailModal record={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
