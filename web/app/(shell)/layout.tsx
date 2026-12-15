import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ShellChrome from "./ShellChrome";
import { MeProvider } from "@/app/(shell)/contexts/MeContext";
import { BarbeariasProvider } from "@/app/(shell)/contexts/BarbeariasContext";
import LoadingOverlay from "@/app/components/LoadingOverlay";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function AuthGate({ children }: { children: React.ReactNode }) {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  const res = await fetch(`${API_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (res.status === 401) {
    redirect("/login");
  }

  return (
    <MeProvider me={null} atualizadoEm={null}>
      <BarbeariasProvider barbeariasDados={null} atualizadoEm={null}>
        <ShellChrome>{children}</ShellChrome>
      </BarbeariasProvider>
    </MeProvider>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<LoadingOverlay />}>
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}
