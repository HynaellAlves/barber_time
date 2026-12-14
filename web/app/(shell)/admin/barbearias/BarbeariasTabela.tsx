"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";
import { BarbeariaAcoesBotoes, BarbeariaFormEdicao } from "./BarbeariaAcoes";

type Barbearia = {
  id: string;
  nome: string;
};

export default function BarbeariasTabela({ barbearias }: { barbearias: Barbearia[] }) {
  const [selecionado, setSelecionado] = useState<Barbearia | null>(null);

  return (
    <>
      <Table headers={["Nome"]}>
        {barbearias.map((b) => (
          <TableRow key={b.id} onClick={() => setSelecionado(b)}>
            <td className="px-5 py-4 font-medium text-foreground">{b.nome}</td>
          </TableRow>
        ))}
        {barbearias.length === 0 && (
          <tr>
            <td colSpan={1} className="py-6 text-center text-sm text-muted-foreground">
              Nenhuma barbearia cadastrada ainda.
            </td>
          </tr>
        )}
      </Table>

      {selecionado && (
        <DetailModal
          titulo={selecionado.nome}
          onClose={() => setSelecionado(null)}
          campos={[{ label: "Nome", valor: selecionado.nome }]}
          acoes={(entrarEmEdicao) => (
            <BarbeariaAcoesBotoes
              barbearia={selecionado}
              onEditar={entrarEmEdicao}
              onFechar={() => setSelecionado(null)}
            />
          )}
          edicao={(sairDaEdicao) => (
            <BarbeariaFormEdicao
              barbearia={selecionado}
              onSalvo={sairDaEdicao}
              onCancelar={sairDaEdicao}
            />
          )}
        />
      )}
    </>
  );
}
