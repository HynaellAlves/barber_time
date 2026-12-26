"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import BarbershopDetailModal from "./BarbershopDetailModal";

type Barbershop = {
  id: string;
  name: string;
};

export default function BarbershopsTable({ barbershops }: { barbershops: Barbershop[] }) {
  const [selected, setSelected] = useState<Barbershop | null>(null);

  return (
    <>
      <Table headers={["Nome"]}>
        {barbershops.map((b) => (
          <TableRow key={b.id} onClick={() => setSelected(b)}>
            <td className="px-5 py-4 font-medium text-foreground">{b.name}</td>
          </TableRow>
        ))}
        {barbershops.length === 0 && (
          <tr>
            <td colSpan={1} className="py-6 text-center text-sm text-muted-foreground">
              Nenhuma barbearia cadastrada ainda.
            </td>
          </tr>
        )}
      </Table>

      {selected && (
        <BarbershopDetailModal barbershop={selected} onClose={() => setSelected(null)} />
      )}
    </>
  );
}
