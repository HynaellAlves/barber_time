"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";

type Permission = {
  id: string;
  key: string;
  description: string;
};

export default function PermissionsTable({ catalog }: { catalog: Permission[] }) {
  const [selected, setSelected] = useState<Permission | null>(null);

  return (
    <>
      <Table headers={["Chave", "Descrição"]}>
        {catalog.map((permission) => (
          <TableRow key={permission.id} onClick={() => setSelected(permission)}>
            <td className="px-5 py-4 font-medium text-foreground">{permission.key}</td>
            <td className="px-5 py-4 text-muted-foreground">{permission.description}</td>
          </TableRow>
        ))}
        {catalog.length === 0 && (
          <tr>
            <td colSpan={2} className="py-6 text-center text-sm text-muted-foreground">
              Nenhuma permissão cadastrada ainda.
            </td>
          </tr>
        )}
      </Table>

      {selected && (
        <DetailModal
          title={selected.key}
          onClose={() => setSelected(null)}
          fields={[
            { label: "Chave", value: selected.key },
            { label: "Descrição", value: selected.description },
          ]}
        />
      )}
    </>
  );
}
