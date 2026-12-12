import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import CriarBarbeariaForm from "./CriarBarbeariaForm";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Barbearia = {
  id: string;
  nome: string;
};

export default async function BarbeariasPage() {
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
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div>
        <p className="text-xs font-semibold tracking-widest text-brand">
          UNIDADES
        </p>
        <h1 className="mt-1 text-3xl font-bold text-foreground">Barbearias</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Gerencie as unidades cadastradas na plataforma.
        </p>
      </div>

      <CriarBarbeariaForm />

      <div className="flex flex-col gap-2">
        {barbearias.map((b) => (
          <div
            key={b.id}
            className="flex items-center justify-between rounded-xl border border-border-subtle bg-background px-5 py-4"
          >
            <p className="text-sm font-medium text-foreground">{b.nome}</p>
            <span className="text-xs text-muted-foreground">{b.id}</span>
          </div>
        ))}
        {barbearias.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nenhuma barbearia cadastrada ainda.
          </p>
        )}
      </div>
    </div>
  );
}
