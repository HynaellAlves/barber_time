"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";
import { BarbershopActionsBotoes, BarbeariaFormEdicao } from "./BarbershopActions";

type Barbearia = {
  id: string;
  nome: string;
};

export default function BarbershopsTable({ barbearias }: { barbearias: Barbearia[] }) {
  const [selected, setSelected] = useState<Barbearia | null>(null);

  return (
    <>
      <Table headers={["Nome"]}>
        {barbearias.map((b) => (
          <TableRow key={b.id} onClick={() => setSelected(b)}>
            <td className="px-5 py-4 font-medium text-foreground">{b.nome}</td>
          </TableRow>
        ))}
        {barbearias.length === 0 && (
          <tr>
            <td colSpan={1} className="py-6 text-center text-sm text-muted-foreground">
              Nenhuma barbershop cadastrada ainda.
            </td>
          </tr>
        )}
      </Table>

      {selected && (
        <DetailModal
          title={selected.nome}
          onClose={() => setSelected(null)}
          fields={[{ label: "Nome", value: selected.nome }]}
          actions={(enterEdit) => (
            <BarbershopActionsBotoes
              barbershop={selected}
              onEditar={enterEdit}
              onFechar={() => setSelected(null)}
            />
          )}
          editContent={(exitEdit) => (
            <BarbeariaFormEdicao
              barbershop={selected}
              onSalvo={exitEdit}
              onCancelar={exitEdit}
            />
          )}
        />
      )}
    </>
  );
}
