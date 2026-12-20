"use client";

import { useBarbershops } from "@/app/(shell)/contexts/BarbershopsContext";
import NewBarbershopModal from "./NewBarbershopModal";
import BarbershopsTable from "./BarbershopsTable";
import PageHeader from "@/app/components/PageHeader";

export default function BarbeariasPage() {
  const { barbershopsData } = useBarbershops();

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          eyebrow="UNIDADES"
          title="Barbearias"
          description="Gerencie as unidades cadastradas na plataforma."
        />

        <NewBarbershopModal />
      </div>

      <BarbershopsTable barbershops={barbershopsData?.barbershops ?? []} />
    </div>
  );
}
