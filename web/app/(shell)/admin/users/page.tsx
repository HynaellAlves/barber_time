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

type Barbershop = {
  id: string;
  name: string;
};

type User = {
  id: string;
  name: string;
  role: string;
  deactivatedAt: string | null;
  credential: { email: string };
  barbershopUsers: { barbershopId: string }[];
};

type Profile = {
  role: string;
  description: string;
  deactivatedAt: string | null;
};

async function NewUserButton() {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const [resBarbershops, resProfiles] = await Promise.all([
    fetch(`${API_URL}/barbershops`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
    fetch(`${API_URL}/profiles`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
  ]);

  if (resBarbershops.status === 401 || resProfiles.status === 401) {
    redirect("/login");
  }

  const barbershops: Barbershop[] = resBarbershops.ok ? await resBarbershops.json() : [];
  const profilesData: { profiles: Profile[] } = resProfiles.ok
    ? await resProfiles.json()
    : { profiles: [] };
  const profiles = profilesData.profiles.filter((p) => !p.deactivatedAt);

  return <NewUserModal barbershops={barbershops} profiles={profiles} />;
}

async function UsersPanel() {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const [resBarbershops, resUsers, resProfiles] = await Promise.all([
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

  if (resBarbershops.status === 401 || resUsers.status === 401 || resProfiles.status === 401) {
    redirect("/login");
  }

  const barbershops: Barbershop[] = resBarbershops.ok ? await resBarbershops.json() : [];
  const users: User[] = resUsers.ok ? await resUsers.json() : [];
  const profilesData: { profiles: Profile[] } = resProfiles.ok
    ? await resProfiles.json()
    : { profiles: [] };
  const profiles = profilesData.profiles.filter((p) => !p.deactivatedAt);

  const totalUsers = users.length;
  const totalAdmins = users.filter((u) => u.role === "ADMIN").length;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 min-[950px]:grid-cols-3">
        <StatCard
          icon={Users}
          value={totalUsers}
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
          value={totalUsers}
          label="ACESSOS ATIVOS"
          description="Sessões válidas no momento."
        />
      </div>

      <UsersTable users={users} barbershops={barbershops} profiles={profiles} />
    </>
  );
}

export default function UsersPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          eyebrow="CONTROLE DE ACESSO"
          title="Usuários"
          description="Gerencie quem tem acesso à plataforma Barber Time."
        />

        <Suspense fallback={null}>
          <NewUserButton />
        </Suspense>
      </div>

      <Suspense fallback={<LoadingOverlay />}>
        <UsersPanel />
      </Suspense>
    </div>
  );
}
