import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Users, Star, Check } from "lucide-react";
import StatCard from "@/app/components/StatCard";
import NovoUsuarioModal from "./NovoUsuarioModal";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import PageHeader from "@/app/components/PageHeader";
import UsuariosTabela from "./UsuariosTabela";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Barbearia = {
  id: string;
  nome: string;
};

type User = {
  id: string;
  nome: string;
  role: string;
  desactiveAt: string | null;
  credencial: { email: string };
  barbeariaVinculos: { barbeariaId: string }[];
};

type Perfil = {
  role: string;
  descricao: string;
  desactiveAt: string | null;
};

async function BotaoNovoUsuario() {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const [resBarbearias, resPerfis] = await Promise.all([
    fetch(`${API_URL}/barbearias`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
    fetch(`${API_URL}/perfis`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
  ]);

  if (resBarbearias.status === 401 || resPerfis.status === 401) {
    redirect("/login");
  }

  const barbearias: Barbearia[] = resBarbearias.ok ? await resBarbearias.json() : [];
  const dataPerfis: { perfis: Perfil[] } = resPerfis.ok
    ? await resPerfis.json()
    : { perfis: [] };
  const perfis = dataPerfis.perfis.filter((p) => !p.desactiveAt);

  return <NovoUsuarioModal barbearias={barbearias} perfis={perfis} />;
}

async function PainelUsuarios() {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const [resBarbearias, resUsers, resPerfis] = await Promise.all([
    fetch(`${API_URL}/barbearias`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
    fetch(`${API_URL}/users`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
    fetch(`${API_URL}/perfis`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
  ]);

  if (resBarbearias.status === 401 || resUsers.status === 401 || resPerfis.status === 401) {
    redirect("/login");
  }

  const barbearias: Barbearia[] = resBarbearias.ok ? await resBarbearias.json() : [];
  const users: User[] = resUsers.ok ? await resUsers.json() : [];
  const dataPerfis: { perfis: Perfil[] } = resPerfis.ok
    ? await resPerfis.json()
    : { perfis: [] };
  const perfis = dataPerfis.perfis.filter((p) => !p.desactiveAt);

  const totalUsuarios = users.length;
  const totalAdmins = users.filter((u) => u.role === "ADMIN").length;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 min-[950px]:grid-cols-3">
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

      <UsuariosTabela users={users} barbearias={barbearias} perfis={perfis} />
    </>
  );
}

export default function UsuariosPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          eyebrow="CONTROLE DE ACESSO"
          titulo="Usuários"
          descricao="Gerencie quem tem acesso à plataforma Barber Time."
        />

        <Suspense fallback={null}>
          <BotaoNovoUsuario />
        </Suspense>
      </div>

      <Suspense fallback={<LoadingOverlay />}>
        <PainelUsuarios />
      </Suspense>
    </div>
  );
}
