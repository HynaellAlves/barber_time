"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";

export type RegistroAuditoria = {
  id: string;
  entidade: string;
  entidadeId: string;
  acao: string;
  userEmail: string;
  payload: unknown;
  createdAt: string;
};

function formatarData(iso: string) {
  return new Date(iso).toLocaleString("pt-BR");
}

export default function AuditoriaTabela({ registros }: { registros: RegistroAuditoria[] }) {
  const [selecionado, setSelecionado] = useState<RegistroAuditoria | null>(null);

  return (
    <>
      <Table headers={["Data/Hora", "Usuário", "Entidade", "Ação"]}>
        {registros.map((registro) => (
          <TableRow key={registro.id} onClick={() => setSelecionado(registro)}>
            <td className="px-5 py-4 text-muted-foreground">{formatarData(registro.createdAt)}</td>
            <td className="px-5 py-4 font-medium text-foreground">{registro.userEmail}</td>
            <td className="px-5 py-4 text-muted-foreground">{registro.entidade}</td>
            <td className="px-5 py-4 text-muted-foreground">{registro.acao}</td>
          </TableRow>
        ))}
        {registros.length === 0 && (
          <tr>
            <td colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
              Nenhum registro de auditoria ainda.
            </td>
          </tr>
        )}
      </Table>

      {selecionado && (
        <DetailModal
          titulo={`${selecionado.entidade} · ${selecionado.acao}`}
          onClose={() => setSelecionado(null)}
          campos={[
            { label: "Data/Hora", valor: formatarData(selecionado.createdAt) },
            { label: "Usuário", valor: selecionado.userEmail },
            { label: "Entidade", valor: selecionado.entidade },
            { label: "Id da entidade", valor: selecionado.entidadeId },
            { label: "Ação", valor: selecionado.acao },
            {
              label: "Payload",
              valor: (
                <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted-bg p-3 text-xs">
                  {JSON.stringify(selecionado.payload, null, 2)}
                </pre>
              ),
            },
          ]}
        />
      )}
    </>
  );
}
