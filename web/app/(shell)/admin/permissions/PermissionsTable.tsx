"use client";

import { useState } from "react";
import { KeyRound, FileText } from "lucide-react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";
import { labelPermissao } from "@/app/lib/permissionLabels";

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
            <td className="px-5 py-4 text-muted-foreground">
              {labelPermissao(permission.key, permission.description)}
            </td>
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
          title="Permissão"
          titleIcon={KeyRound}
          onClose={() => setSelected(null)}
          fields={[
            { label: "Chave", value: selected.key, icon: KeyRound },
            {
              label: "Descrição",
              value: labelPermissao(selected.key, selected.description),
              icon: FileText,
            },
          ]}
        />
      )}
    </>
  );
}
