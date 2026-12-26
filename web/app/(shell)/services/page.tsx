import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import NewServiceModal from "./NewServiceModal";
import ServicesTable from "./ServicesTable";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Barber = {
  id: string;
  name: string;
  role: string;
};

type Service = {
  id: string;
  barberId: string;
  name: string;
  durationMinutes: number;
  price: string;
  deactivatedAt: string | null;
};

async function loadContext() {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const resMe = await fetch(`${API_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (resMe.status === 401) {
    redirect("/login");
  }
  const me: { userId: string; permissions: string[] } = await resMe.json();
  const canSeeAllUsers = me.permissions.includes("users.read");

  const [resServices, resUsers] = await Promise.all([
    fetch(`${API_URL}/services`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
    canSeeAllUsers
      ? fetch(`${API_URL}/users`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        })
      : Promise.resolve(null),
  ]);

  if (resServices.status === 401) {
    redirect("/login");
  }

  const services: Service[] = resServices.ok ? await resServices.json() : [];
  const users: Barber[] = resUsers?.ok ? await resUsers.json() : [];
  const barbers = users.filter((u) => u.role === "BARBER");
  const ownBarberId = me.userId;

  return { services, barbers, ownBarberId };
}

async function NewServiceButton() {
  const { barbers, ownBarberId } = await loadContext();
  return <NewServiceModal barbers={barbers} ownBarberId={ownBarberId} />;
}

async function ServicesPanel() {
  const { services, barbers } = await loadContext();
  return <ServicesTable services={services} barbers={barbers} />;
}

export default function ServicesPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          eyebrow="CATÁLOGO"
          title="Serviços"
          description="Cadastre e gerencie os serviços oferecidos."
        />

        <Suspense fallback={null}>
          <NewServiceButton />
        </Suspense>
      </div>

      <Suspense fallback={<LoadingOverlay />}>
        <ServicesPanel />
      </Suspense>
    </div>
  );
}
