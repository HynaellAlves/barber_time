import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import CriarBarbeariaForm from "./CriarBarbeariaForm";
import BarbeariaAcoes from "./BarbeariaAcoes";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import PageHeader from "@/app/components/PageHeader";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Barbearia = {
  id: string;
  nome: string;
};

async function ListaBarbearias() {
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

  return (
    <>
      <CriarBarbeariaForm />

      <div className="flex flex-col gap-2">
        {barbearias.map((b) => (
          <div
            key={b.id}
            className="flex items-center justify-between rounded-xl border border-border-subtle bg-background px-5 py-4"
          >
            <p className="text-sm font-medium text-foreground">{b.nome}</p>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground">{b.id}</span>
              <BarbeariaAcoes barbearia={b} />
            </div>
          </div>
        ))}
        {barbearias.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nenhuma barbearia cadastrada ainda.
          </p>
        )}
      </div>
    </>
  );
}

export default function BarbeariasPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <PageHeader
        eyebrow="UNIDADES"
        titulo="Barbearias"
        descricao="Gerencie as unidades cadastradas na plataforma."
      />

      <Suspense fallback={<LoadingOverlay />}>
        <ListaBarbearias />
      </Suspense>
    </div>
  );
}
