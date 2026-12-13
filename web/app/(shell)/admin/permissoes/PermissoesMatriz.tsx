"use client";

import { useRouter } from "next/navigation";
import { useMe } from "../../MeContext";

type Permissao = {
  id: string;
  chave: string;
  descricao: string;
};

type Perfil = {
  id: string;
  role: "ADMIN" | "BARBEIRO";
  descricao: string;
  permissoes: { permissao: { id: string; chave: string } }[];
};

export default function PermissoesMatriz({
  perfis,
  catalogo,
}: {
  perfis: Perfil[];
  catalogo: Permissao[];
}) {
  const me = useMe();
  const router = useRouter();
  const podeEditar = me?.permissoes.includes("perfis.editar") ?? false;

  async function alternar(perfil: Perfil, permissao: Permissao, concedida: boolean) {
    if (concedida) {
      await fetch(`/api/perfis/${perfil.id}/permissoes/${permissao.id}`, {
        method: "DELETE",
      });
    } else {
      await fetch(`/api/perfis/${perfil.id}/permissoes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissaoId: permissao.id }),
      });
    }
    router.refresh();
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border-subtle">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border-subtle bg-muted-bg text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-5 py-3 font-medium">Permissão</th>
            {perfis.map((perfil) => (
              <th key={perfil.id} className="px-5 py-3 text-center font-medium">
                {perfil.role}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {catalogo.map((permissao) => (
            <tr
              key={permissao.id}
              className="border-b border-border-subtle bg-background last:border-0"
            >
              <td className="px-5 py-4">
                <p className="font-medium text-foreground">{permissao.chave}</p>
                <p className="text-xs text-muted-foreground">{permissao.descricao}</p>
              </td>
              {perfis.map((perfil) => {
                const concedida = perfil.permissoes.some(
                  (p) => p.permissao.id === permissao.id,
                );
                return (
                  <td key={perfil.id} className="px-5 py-4 text-center">
                    <input
                      type="checkbox"
                      checked={concedida}
                      disabled={!podeEditar}
                      onChange={() => alternar(perfil, permissao, concedida)}
                      className="h-4 w-4 cursor-pointer accent-brand disabled:cursor-not-allowed"
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
