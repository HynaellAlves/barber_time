import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import NewServiceModal from "./NewServiceModal";
import ServicesTable from "./ServicesTable";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Barbershop = {
  id: string;
  name: string;
};

type Service = {
  id: string;
  barbershopId: string;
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
  const me: { permissions: string[]; barbershopLinks: { barbershopId: string }[] } =
    await resMe.json();
  const canSeeAllBarbershops = me.permissions.includes("barbershops.read");

  const [resServices, resBarbershops] = await Promise.all([
    fetch(`${API_URL}/services`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),
    canSeeAllBarbershops
      ? fetch(`${API_URL}/barbershops`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        })
      : Promise.resolve(null),
  ]);

  if (resServices.status === 401) {
    redirect("/login");
  }

  const services: Service[] = resServices.ok ? await resServices.json() : [];
  const barbershops: Barbershop[] = resBarbershops?.ok ? await resBarbershops.json() : [];
  const ownBarbershopIds = me.barbershopLinks.map((l) => l.barbershopId);

  return { services, barbershops, ownBarbershopIds };
}

async function NewServiceButton() {
  const { barbershops, ownBarbershopIds } = await loadContext();
  return <NewServiceModal barbershops={barbershops} ownBarbershopIds={ownBarbershopIds} />;
}

async function ServicesPanel() {
  const { services, barbershops } = await loadContext();
  return <ServicesTable services={services} barbershops={barbershops} />;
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
