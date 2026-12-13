import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import PageHeader from "@/app/components/PageHeader";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Permissao = {
  id: string;
  chave: string;
  descricao: string;
};

async function PainelPermissoes() {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const res = await fetch(`${API_URL}/perfis`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (res.status === 401) {
    redirect("/login");
  }

  const data: { catalogo: Permissao[] } = res.ok ? await res.json() : { catalogo: [] };

  return (
    <div className="overflow-hidden rounded-xl border border-border-subtle">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border-subtle bg-muted-bg text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-5 py-3 font-medium">Chave</th>
            <th className="px-5 py-3 font-medium">Descrição</th>
          </tr>
        </thead>
        <tbody>
          {data.catalogo.map((permissao) => (
            <tr
              key={permissao.id}
              className="border-b border-border-subtle bg-background last:border-0"
            >
              <td className="px-5 py-4 font-medium text-foreground">{permissao.chave}</td>
              <td className="px-5 py-4 text-muted-foreground">{permissao.descricao}</td>
            </tr>
          ))}
          {data.catalogo.length === 0 && (
            <tr>
              <td colSpan={2} className="py-6 text-center text-sm text-muted-foreground">
                Nenhuma permissão cadastrada ainda.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function PermissoesPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <PageHeader
        eyebrow="CONTROLE DE ACESSO"
        titulo="Permissões"
        descricao="Catálogo de permissões disponíveis no sistema."
      />

      <Suspense fallback={<LoadingOverlay />}>
        <PainelPermissoes />
      </Suspense>
    </div>
  );
}
