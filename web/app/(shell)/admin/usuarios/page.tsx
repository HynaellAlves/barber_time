import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Users, Star, Check } from "lucide-react";
import StatCard from "@/app/components/StatCard";
import NovoUsuarioModal from "./NovoUsuarioModal";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import PageHeader from "@/app/components/PageHeader";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Barbearia = {
  id: string;
  nome: string;
};

type User = {
  id: string;
  nome: string;
  role: "ADMIN" | "BARBEIRO";
  credencial: { email: string };
  barbeariaVinculos: { barbeariaId: string }[];
};

async function PainelUsuarios() {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const [resBarbearias, resUsers] = await Promise.all([
    fetch(`${API_URL}/barbearias`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
    fetch(`${API_URL}/users`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
  ]);

  if (resBarbearias.status === 401 || resUsers.status === 401) {
    redirect("/login");
  }

  const barbearias: Barbearia[] = resBarbearias.ok ? await resBarbearias.json() : [];
  const users: User[] = resUsers.ok ? await resUsers.json() : [];

  const totalUsuarios = users.length;
  const totalAdmins = users.filter((u) => u.role === "ADMIN").length;

  return (
    <>
      <div className="flex justify-end">
        <NovoUsuarioModal barbearias={barbearias} />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard
          icon={Users}
          value={totalUsuarios}
          label="TOTAL DE USUÁRIOS"
          description="Com acesso à plataforma."
        />
        <StatCard
          icon={Star}
          value={totalAdmins}
          label="ADMINISTRADORES"
          description="Com permissão total no sistema."
        />
        <StatCard
          icon={Check}
          value={totalUsuarios}
          label="ACESSOS ATIVOS"
          description="Sessões válidas no momento."
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-border-subtle">
       <table className="w-full text-left text-sm">
        <thead>
         <tr className="border-b border-border-subtle bg-muted-bg text-xs uppercase tracking-wide text-muted-foreground">
          <th className="px-5 py-3 font-medium">Nome</th>
          <th className="px-5 py-3 font-medium">E-mail</th>
          <th className="px-5 py-3 font-medium">Barbearia</th>
          <th className="px-5 py-3 font-medium">Cargo</th>
         </tr>
        </thead>
        <tbody>
        {users.map((u) => (
          <tr
            key={u.id}
            className="border-b border-border-subtle bg-background last:border-0"
          >
            <td className="px-5 py-4 font-medium text-foreground">{u.nome}</td>
            <td className="px-5 py-4 text-muted-foreground">{u.credencial.email}</td>
            <td className="px-5 py-4 text-muted-foreground">
              {u.barbeariaVinculos.length > 0
                ? barbearias.find((b) => b.id === u.barbeariaVinculos[0].barbeariaId)?.nome
                : "—"}
            </td>
            <td className="px-5 py-4">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  u.role === "ADMIN"
                    ? "bg-brand/15 text-brand"
                    : "bg-muted-bg text-muted-foreground"
                }`}
              >
                {u.role}
              </span>
            </td>
          </tr>
        ))}
        {users.length === 0 && (
          <tr>
            <td colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
              Nenhum usuário cadastrado ainda.
            </td>
          </tr>
        )}
        </tbody>
       </table>
      </div>
    </>
  );
}

export default function UsuariosPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <PageHeader
        eyebrow="CONTROLE DE ACESSO"
        titulo="Usuários"
        descricao="Gerencie quem tem acesso à plataforma Barber Time."
      />

      <Suspense fallback={<LoadingOverlay />}>
        <PainelUsuarios />
      </Suspense>
    </div>
  );
}
