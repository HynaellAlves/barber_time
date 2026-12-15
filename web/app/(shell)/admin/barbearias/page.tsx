"use client";

import { useBarbearias } from "@/app/(shell)/contexts/BarbeariasContext";
import NovaBarbeariaModal from "./NovaBarbeariaModal";
import BarbeariasTabela from "./BarbeariasTabela";
import PageHeader from "@/app/components/PageHeader";

export default function BarbeariasPage() {
  const { barbeariasDados } = useBarbearias();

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

      <BarbeariasTabela barbearias={barbeariasDados?.barbearias ?? []} />
    </div>
  );
}
