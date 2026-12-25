"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";
import { formatCurrency } from "@/app/lib/formatters/number";
import { ServiceActionButtons, ServiceEditForm } from "./ServiceActions";

type Barbershop = {
  id: string;
  name: string;
};

type Service = {
  id: string;
  barbershopId: string;
  name: string;
  durationMinutes: number;
  price: string;
  deactivatedAt: string | null;
};

export default function ServicesTable({
  services,
  barbershops,
}: {
  services: Service[];
  barbershops: Barbershop[];
}) {
  const [selected, setSelected] = useState<Service | null>(null);

  function barbershopName(s: Service) {
    return barbershops.find((b) => b.id === s.barbershopId)?.name ?? "—";
  }

  return (
    <>
      <Table headers={["Nome", "Barbearia", "Duração", "Preço"]}>
        {services.map((s) => (
          <TableRow key={s.id} onClick={() => setSelected(s)}>
            <td className="px-5 py-4 font-medium text-foreground">{s.name}</td>
            <td className="px-5 py-4 text-muted-foreground">{barbershopName(s)}</td>
            <td className="px-5 py-4 text-muted-foreground">{s.durationMinutes} min</td>
            <td className="px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="text-foreground">{formatCurrency(Number(s.price))}</span>
                {s.deactivatedAt && (
                  <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-500">
                    Desativado
                  </span>
                )}
              </div>
            </td>
          </TableRow>
        ))}
        {services.length === 0 && (
          <tr>
            <td colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
              Nenhum serviço cadastrado ainda.
            </td>
          </tr>
        )}
      </Table>

      {selected && (
        <DetailModal
          title={selected.name}
          onClose={() => setSelected(null)}
          fields={[
            { label: "Nome", value: selected.name },
            { label: "Barbearia", value: barbershopName(selected) },
            { label: "Duração", value: `${selected.durationMinutes} min` },
            { label: "Preço", value: formatCurrency(Number(selected.price)) },
            { label: "Status", value: selected.deactivatedAt ? "Desativado" : "Ativo" },
          ]}
          actions={(enterEdit) => (
            <ServiceActionButtons
              service={selected}
              onEdit={enterEdit}
              onClose={() => setSelected(null)}
            />
          )}
          editContent={(exitEdit) => (
            <ServiceEditForm
              service={selected}
              onSaved={exitEdit}
              onCancel={exitEdit}
            />
          )}
        />
      )}
    </>
  );
}
