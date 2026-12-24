import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import WorkScheduleView from "./WorkScheduleView";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Barber = {
  id: string;
  name: string;
};

async function loadBarbers(): Promise<Barber[]> {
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
  const me: { permissions: string[] } = await resMe.json();

  if (!me.permissions.includes("schedules.readall")) {
    return [];
  }

  const resUsers = await fetch(`${API_URL}/users`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!resUsers.ok) {
    return [];
  }

  const users: { id: string; name: string; role: string; deactivatedAt: string | null }[] =
    await resUsers.json();
  return users
    .filter((u) => u.role === "BARBER" && !u.deactivatedAt)
    .map((u) => ({ id: u.id, name: u.name }));
}

export default async function WorkSchedulePage() {
  const barbers = await loadBarbers();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <PageHeader
        eyebrow="EXPEDIENTE"
        title="Horário de trabalho"
        description="Defina os dias e horários de expediente dos barbeiros."
      />

      <WorkScheduleView barbers={barbers} />
    </div>
  );
}
