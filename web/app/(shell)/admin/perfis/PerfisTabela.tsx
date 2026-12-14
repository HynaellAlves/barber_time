"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";
import Button from "@/app/components/Button";
import EditarPermissoesCampos from "./EditarPermissoesCampos";
import { useMe } from "../../MeContext";

type Perfil = {
  id: string;
  role: "ADMIN" | "BARBEIRO";
  descricao: string;
  desactiveAt: string | null;
  permissoes: { permissao: { id: string; chave: string } }[];
};

type Permissao = {
  id: string;
  chave: string;
  descricao: string;
};

export default function PerfisTabela({
  perfis,
  catalogo,
}: {
  perfis: Perfil[];
  catalogo: Permissao[];
}) {
  const me = useMe();
  const router = useRouter();
  const [selecionado, setSelecionado] = useState<Perfil | null>(null);

  const podeEditar = me?.permissoes.includes("perfis.editar") ?? false;

  return (
    <>
      <Table headers={["Perfil", "Descrição", "Permissões", "Status"]}>
        {perfis.map((perfil) => (
          <TableRow key={perfil.id} onClick={() => setSelecionado(perfil)}>
            <td className="px-5 py-4 font-medium text-foreground">{perfil.role}</td>
            <td className="px-5 py-4 text-muted-foreground">{perfil.descricao}</td>
            <td className="px-5 py-4 text-muted-foreground">{perfil.permissoes.length}</td>
            <td className="px-5 py-4">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  perfil.desactiveAt ? "bg-red-500/15 text-red-500" : "bg-brand/15 text-brand"
                }`}
              >
                {perfil.desactiveAt ? "Desativado" : "Ativo"}
              </span>
            </td>
          </TableRow>
        ))}
        {perfis.length === 0 && (
          <tr>
            <td colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
              Nenhum perfil cadastrado ainda.
            </td>
          </tr>
        )}
      </Table>

      {selecionado && (
        <DetailModal
          titulo={selecionado.role}
          onClose={() => setSelecionado(null)}
          campos={[
            { label: "Perfil", valor: selecionado.role },
            { label: "Descrição", valor: selecionado.descricao },
            { label: "Status", valor: selecionado.desactiveAt ? "Desativado" : "Ativo" },
            {
              label: "Permissões",
              valor:
                selecionado.permissoes.length > 0
                  ? selecionado.permissoes.map((p) => p.permissao.chave).join(", ")
                  : "Nenhuma",
            },
          ]}
          acoes={(entrarEmEdicao) =>
            podeEditar && (
              <Button variant="ghost" onClick={entrarEmEdicao}>
                <Pencil size={14} />
                Editar permissões
              </Button>
            )
          }
          edicao={(sairDaEdicao) => (
            <EditarPermissoesCampos
              perfil={selecionado}
              catalogo={catalogo}
              onSalvo={() => {
                sairDaEdicao();
                router.refresh();
              }}
              onCancelar={sairDaEdicao}
            />
          )}
        />
      )}
    </>
  );
}
