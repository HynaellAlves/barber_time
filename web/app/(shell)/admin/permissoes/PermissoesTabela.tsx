"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";

type Permissao = {
  id: string;
  chave: string;
  descricao: string;
};

export default function PermissoesTabela({ catalogo }: { catalogo: Permissao[] }) {
  const [selecionado, setSelecionado] = useState<Permissao | null>(null);

  return (
    <>
      <Table headers={["Chave", "Descrição"]}>
        {catalogo.map((permissao) => (
          <TableRow key={permissao.id} onClick={() => setSelecionado(permissao)}>
            <td className="px-5 py-4 font-medium text-foreground">{permissao.chave}</td>
            <td className="px-5 py-4 text-muted-foreground">{permissao.descricao}</td>
          </TableRow>
        ))}
        {catalogo.length === 0 && (
          <tr>
            <td colSpan={2} className="py-6 text-center text-sm text-muted-foreground">
              Nenhuma permissão cadastrada ainda.
            </td>
          </tr>
        )}
      </Table>

      {selecionado && (
        <DetailModal
          titulo={selecionado.chave}
          onClose={() => setSelecionado(null)}
          campos={[
            { label: "Chave", valor: selecionado.chave },
            { label: "Descrição", valor: selecionado.descricao },
          ]}
        />
      )}
    </>
  );
}
