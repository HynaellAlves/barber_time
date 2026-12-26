"use client";

import { useState } from "react";
import { Scissors, User, Clock, DollarSign, CircleCheck } from "lucide-react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";
import Badge from "@/app/components/Badge";
import { formatCurrency } from "@/app/lib/formatters/number";
import { ServiceActionButtons, ServiceEditForm } from "./ServiceActions";

type Barber = {
  id: string;
  name: string;
};

type Service = {
  id: string;
  barberId: string;
  name: string;
  durationMinutes: number;
  price: string;
  deactivatedAt: string | null;
};

export default function ServicesTable({
  services,
  barbers,
}: {
  services: Service[];
  barbers: Barber[];
}) {
  const [selected, setSelected] = useState<Service | null>(null);

  function barberName(s: Service) {
    return barbers.find((b) => b.id === s.barberId)?.name ?? "—";
  }

  return (
    <>
      <Table headers={["Nome", "Barbeiro", "Duração", "Preço"]}>
        {services.map((s) => (
          <TableRow key={s.id} onClick={() => setSelected(s)}>
            <td className="px-5 py-4 font-medium text-foreground">{s.name}</td>
            <td className="px-5 py-4 text-muted-foreground">{barberName(s)}</td>
            <td className="px-5 py-4 text-muted-foreground">{s.durationMinutes} min</td>
            <td className="px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="text-foreground">{formatCurrency(Number(s.price))}</span>
                {s.deactivatedAt && <Badge variant="danger">Desativado</Badge>}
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
          title="Serviço"
          titleIcon={Scissors}
          onClose={() => setSelected(null)}
          fields={[
            { label: "Nome", value: selected.name, icon: Scissors },
            { label: "Barbeiro", value: barberName(selected), icon: User },
            {
              label: "Duração",
              value: <Badge variant="neutral">{selected.durationMinutes} min</Badge>,
              icon: Clock,
            },
            { label: "Preço", value: formatCurrency(Number(selected.price)), icon: DollarSign },
            {
              label: "Status",
              value: (
                <Badge variant={selected.deactivatedAt ? "danger" : "success"}>
                  {selected.deactivatedAt ? "Desativado" : "Ativo"}
                </Badge>
              ),
              icon: CircleCheck,
            },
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
