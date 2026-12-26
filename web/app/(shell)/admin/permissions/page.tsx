import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import PageHeader from "@/app/components/PageHeader";
import PermissionsTable from "./PermissionsTable";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Permission = {
  id: string;
  key: string;
  description: string;
};

async function PainelPermissoes() {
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

  const data: { catalog: Permission[] } = res.ok ? await res.json() : { catalog: [] };

  return <PermissionsTable catalog={data.catalog} />;
}

export default function PermissoesPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <PageHeader
        title="Permissões"
        description="Catálogo de permissões disponíveis no sistema."
      />

      <Suspense fallback={<LoadingOverlay />}>
        <PainelPermissoes />
      </Suspense>
    </div>
  );
}
