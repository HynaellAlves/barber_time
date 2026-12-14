import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import NovaBarbeariaModal from "./NovaBarbeariaModal";
import BarbeariasTabela from "./BarbeariasTabela";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import PageHeader from "@/app/components/PageHeader";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Barbearia = {
  id: string;
  nome: string;
};

async function PainelBarbearias() {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const res = await fetch(`${API_URL}/barbearias`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (res.status === 401) {
    redirect("/login");
  }

  const barbearias: Barbearia[] = res.ok ? await res.json() : [];

  return <BarbeariasTabela barbearias={barbearias} />;
}

export default function BarbeariasPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          eyebrow="UNIDADES"
          titulo="Barbearias"
          descricao="Gerencie as unidades cadastradas na plataforma."
        />

        <NovaBarbeariaModal />
      </div>

      <Suspense fallback={<LoadingOverlay />}>
        <PainelBarbearias />
      </Suspense>
    </div>
  );
}
