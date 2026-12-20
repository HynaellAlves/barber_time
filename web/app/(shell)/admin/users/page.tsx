import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Users, Star, Check } from "lucide-react";
import StatCard from "@/app/components/StatCard";
import NewUserModal from "./NewUserModal";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import PageHeader from "@/app/components/PageHeader";
import UsersTable from "./UsersTable";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Barbearia = {
  id: string;
  nome: string;
};

type User = {
  id: string;
  nome: string;
  role: string;
  deactivatedAt: string | null;
  credencial: { email: string };
  barbeariaVinculos: { barbeariaId: string }[];
};

type Perfil = {
  role: string;
  description: string;
  deactivatedAt: string | null;
};

async function BotaoNovoUsuario() {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const [resBarbearias, resPerfis] = await Promise.all([
    fetch(`${API_URL}/barbershops`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
    fetch(`${API_URL}/profiles`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
  ]);

  if (resBarbearias.status === 401 || resPerfis.status === 401) {
    redirect("/login");
  }

  const barbearias: Barbearia[] = resBarbearias.ok ? await resBarbearias.json() : [];
  const dataPerfis: { profiles: Perfil[] } = resPerfis.ok
    ? await resPerfis.json()
    : { profiles: [] };
  const profiles = dataPerfis.profiles.filter((p) => !p.deactivatedAt);

  return <NewUserModal barbearias={barbearias} profiles={profiles} />;
}

async function PainelUsuarios() {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const [resBarbearias, resUsers, resPerfis] = await Promise.all([
    fetch(`${API_URL}/barbershops`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
    fetch(`${API_URL}/users`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
    fetch(`${API_URL}/profiles`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
  ]);

  if (resBarbearias.status === 401 || resUsers.status === 401 || resPerfis.status === 401) {
    redirect("/login");
  }

  const barbearias: Barbearia[] = resBarbearias.ok ? await resBarbearias.json() : [];
  const users: User[] = resUsers.ok ? await resUsers.json() : [];
  const dataPerfis: { profiles: Perfil[] } = resPerfis.ok
    ? await resPerfis.json()
    : { profiles: [] };
  const profiles = dataPerfis.profiles.filter((p) => !p.deactivatedAt);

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

      <UsersTable users={users} barbearias={barbearias} profiles={profiles} />
    </>
  );
}

export default function UsuariosPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          eyebrow="CONTROLE DE ACESSO"
          title="Usuários"
          description="Gerencie quem tem acesso à plataforma Barber Time."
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
