import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import PageHeader from "@/app/components/PageHeader";
import PerfisTabela from "./PerfisTabela";
import NovoPerfilModal from "./NovoPerfilModal";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Perfil = {
  id: string;
  role: string;
  descricao: string;
  desactiveAt: string | null;
  permissoes: { permissao: { id: string; chave: string } }[];
};

type Permissao = {
  id: string;
  chave: string;
  descricao: string;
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

  const data: { perfis: Perfil[]; catalogo: Permissao[] } = res.ok
    ? await res.json()
    : { perfis: [], catalogo: [] };

  return <PerfisTabela perfis={data.perfis} catalogo={data.catalogo} />;
}

export default function PerfisPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          eyebrow="CONTROLE DE ACESSO"
          titulo="Perfis"
          descricao="Perfis existentes na plataforma."
        />

        <NovoPerfilModal />
      </div>

      <Suspense fallback={<LoadingOverlay />}>
        <PainelPerfis />
      </Suspense>
    </div>
  );
}
