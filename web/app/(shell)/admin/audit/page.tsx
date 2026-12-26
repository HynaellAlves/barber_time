import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import AuditTable, { type AuditRecord } from "./AuditTable";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function PainelAuditoria() {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const res = await fetch(`${API_URL}/audit`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (res.status === 401) {
    redirect("/login");
  }

  const records: AuditRecord[] = res.ok ? await res.json() : [];

  return <AuditTable records={records} />;
}

export default function AuditoriaPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <PageHeader
        title="Auditoria"
        description="Histórico de ações realizadas no sistema."
      />

      <Suspense fallback={<LoadingOverlay />}>
        <PainelAuditoria />
      </Suspense>
    </div>
  );
}
