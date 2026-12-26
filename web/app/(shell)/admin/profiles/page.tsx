import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import PageHeader from "@/app/components/PageHeader";
import ProfilesTable from "./ProfilesTable";
import NewProfileModal from "./NewProfileModal";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Perfil = {
  id: string;
  role: string;
  description: string;
  deactivatedAt: string | null;
  profilePermissions: { permission: { id: string; key: string } }[];
};

type Permission = {
  id: string;
  key: string;
  description: string;
};

async function PainelPerfis() {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const res = await fetch(`${API_URL}/profiles`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (res.status === 401) {
    redirect("/login");
  }

  const data: { profiles: Perfil[]; catalog: Permission[] } = res.ok
    ? await res.json()
    : { profiles: [], catalog: [] };

  return <ProfilesTable profiles={data.profiles} catalog={data.catalog} />;
}

export default function PerfisPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          title="Perfis"
          description="Perfis existentes na plataforma."
        />

        <NewProfileModal />
      </div>

      <Suspense fallback={<LoadingOverlay />}>
        <PainelPerfis />
      </Suspense>
    </div>
  );
}
