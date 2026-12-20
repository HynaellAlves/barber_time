"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";
import { UserActionsBotoes, UsuarioFormEdicao } from "./UserActions";

type Barbearia = {
  id: string;
  nome: string;
};

type Perfil = {
  role: string;
  description: string;
};

type User = {
  id: string;
  nome: string;
  role: string;
  deactivatedAt: string | null;
  credencial: { email: string };
  barbeariaVinculos: { barbeariaId: string }[];
};

export default function UsersTable({
  users,
  barbearias,
  profiles,
}: {
  users: User[];
  barbearias: Barbearia[];
  profiles: Perfil[];
}) {
  const [selected, setSelected] = useState<User | null>(null);

  function nomeBarbearia(u: User) {
    return u.barbeariaVinculos.length > 0
      ? barbearias.find((b) => b.id === u.barbeariaVinculos[0].barbeariaId)?.nome
      : "—";
  }

  return (
    <>
      <Table headers={["Nome", "E-mail", "Cargo"]}>
        {users.map((u) => (
          <TableRow key={u.id} onClick={() => setSelected(u)}>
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
                {u.deactivatedAt && (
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

      {selected && (
        <DetailModal
          title={selected.nome}
          onClose={() => setSelected(null)}
          fields={[
            { label: "Nome", value: selected.nome },
            { label: "E-mail", value: selected.credencial.email },
            { label: "Cargo", value: selected.role },
            { label: "Barbearia", value: nomeBarbearia(selected) },
            { label: "Status", value: selected.deactivatedAt ? "Desativado" : "Ativo" },
          ]}
          actions={(enterEdit) => (
            <UserActionsBotoes
              user={selected}
              onEditar={enterEdit}
              onFechar={() => setSelected(null)}
            />
          )}
          editContent={(exitEdit) => (
            <UsuarioFormEdicao
              user={selected}
              barbearias={barbearias}
              profiles={profiles}
              onSalvo={exitEdit}
              onCancelar={exitEdit}
            />
          )}
        />
      )}
    </>
  );
}
