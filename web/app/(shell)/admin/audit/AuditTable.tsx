"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";

export type AuditRecord = {
  id: string;
  entity: string;
  entityId: string;
  action: string;
  userEmail: string;
  payload: unknown;
  createdAt: string;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("pt-BR");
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
            <td className="px-5 py-4 text-muted-foreground">{record.action}</td>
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

      {selected && (
        <DetailModal
          title={`${selected.entity} · ${selected.action}`}
          onClose={() => setSelected(null)}
          fields={[
            { label: "Data/Hora", value: formatDate(selected.createdAt) },
            { label: "Usuário", value: selected.userEmail },
            { label: "Entidade", value: selected.entity },
            { label: "Id da entidade", value: selected.entityId },
            { label: "Ação", value: selected.action },
            {
              label: "Payload",
              value: (
                <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted-bg p-3 text-xs">
                  {JSON.stringify(selected.payload, null, 2)}
                </pre>
              ),
            },
          ]}
        />
      )}
    </>
  );
}
