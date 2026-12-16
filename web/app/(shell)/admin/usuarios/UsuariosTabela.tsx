"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";
import { UsuarioAcoesBotoes, UsuarioFormEdicao } from "./UsuarioAcoes";

type Barbearia = {
  id: string;
  nome: string;
};

type Perfil = {
  role: string;
  descricao: string;
};

type User = {
  id: string;
  nome: string;
  role: string;
  desactiveAt: string | null;
  credencial: { email: string };
  barbeariaVinculos: { barbeariaId: string }[];
};

export default function UsuariosTabela({
  users,
  barbearias,
  perfis,
}: {
  users: User[];
  barbearias: Barbearia[];
  perfis: Perfil[];
}) {
  const [selecionado, setSelecionado] = useState<User | null>(null);

  function nomeBarbearia(u: User) {
    return u.barbeariaVinculos.length > 0
      ? barbearias.find((b) => b.id === u.barbeariaVinculos[0].barbeariaId)?.nome
      : "—";
  }

  return (
    <>
      <Table headers={["Nome", "E-mail", "Cargo"]}>
        {users.map((u) => (
          <TableRow key={u.id} onClick={() => setSelecionado(u)}>
            <td className="px-5 py-4 font-medium text-foreground">{u.nome}</td>
            <td className="px-5 py-4 text-muted-foreground">{u.credencial.email}</td>
            <td className="px-5 py-4">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    u.role === "ADMIN"
                      ? "bg-brand/15 text-brand"
                      : "bg-muted-bg text-muted-foreground"
                  }`}
                >
                  {u.role}
                </span>
                {u.desactiveAt && (
                  <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-500">
                    Desativado
                  </span>
                )}
              </div>
            </td>
          </TableRow>
        ))}
        {users.length === 0 && (
          <tr>
            <td colSpan={3} className="py-6 text-center text-sm text-muted-foreground">
              Nenhum usuário cadastrado ainda.
            </td>
          </tr>
        )}
      </Table>

      {selecionado && (
        <DetailModal
          titulo={selecionado.nome}
          onClose={() => setSelecionado(null)}
          campos={[
            { label: "Nome", valor: selecionado.nome },
            { label: "E-mail", valor: selecionado.credencial.email },
            { label: "Cargo", valor: selecionado.role },
            { label: "Barbearia", valor: nomeBarbearia(selecionado) },
            { label: "Status", valor: selecionado.desactiveAt ? "Desativado" : "Ativo" },
          ]}
          acoes={(entrarEmEdicao) => (
            <UsuarioAcoesBotoes
              user={selecionado}
              onEditar={entrarEmEdicao}
              onFechar={() => setSelecionado(null)}
            />
          )}
          edicao={(sairDaEdicao) => (
            <UsuarioFormEdicao
              user={selecionado}
              barbearias={barbearias}
              perfis={perfis}
              onSalvo={sairDaEdicao}
              onCancelar={sairDaEdicao}
            />
          )}
        />
      )}
    </>
  );
}
