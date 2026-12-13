import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import PageHeader from "@/app/components/PageHeader";
import PermissoesMatriz from "./PermissoesMatriz";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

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

  const data: { perfis: Perfil[]; catalogo: Permissao[] } = res.ok
    ? await res.json()
    : { perfis: [], catalogo: [] };

  return <PermissoesMatriz perfis={data.perfis} catalogo={data.catalogo} />;
}

export default function PermissoesPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <PageHeader
        eyebrow="CONTROLE DE ACESSO"
        titulo="Permissões"
        descricao="Atribua ou revogue permissões por perfil."
      />

      <Suspense fallback={<LoadingOverlay />}>
        <PainelPermissoes />
      </Suspense>
    </div>
  );
}
