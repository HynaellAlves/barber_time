import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import PageHeader from "@/app/components/PageHeader";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Perfil = {
  id: string;
  role: "ADMIN" | "BARBEIRO";
  descricao: string;
  desactiveAt: string | null;
  permissoes: { permissao: { id: string; chave: string } }[];
};

async function PainelPerfis() {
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

  const data: { perfis: Perfil[] } = res.ok ? await res.json() : { perfis: [] };

  return (
    <div className="overflow-hidden rounded-xl border border-border-subtle">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border-subtle bg-muted-bg text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-5 py-3 font-medium">Perfil</th>
            <th className="px-5 py-3 font-medium">Descrição</th>
            <th className="px-5 py-3 font-medium">Permissões</th>
            <th className="px-5 py-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {data.perfis.map((perfil) => (
            <tr
              key={perfil.id}
              className="border-b border-border-subtle bg-background last:border-0"
            >
              <td className="px-5 py-4 font-medium text-foreground">{perfil.role}</td>
              <td className="px-5 py-4 text-muted-foreground">{perfil.descricao}</td>
              <td className="px-5 py-4 text-muted-foreground">{perfil.permissoes.length}</td>
              <td className="px-5 py-4">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    perfil.desactiveAt
                      ? "bg-red-500/15 text-red-500"
                      : "bg-brand/15 text-brand"
                  }`}
                >
                  {perfil.desactiveAt ? "Desativado" : "Ativo"}
                </span>
              </td>
            </tr>
          ))}
          {data.perfis.length === 0 && (
            <tr>
              <td colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
                Nenhum perfil cadastrado ainda.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function PerfisPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <PageHeader
        eyebrow="CONTROLE DE ACESSO"
        titulo="Perfis"
        descricao="Perfis existentes na plataforma."
      />

      <Suspense fallback={<LoadingOverlay />}>
        <PainelPerfis />
      </Suspense>
    </div>
  );
}
