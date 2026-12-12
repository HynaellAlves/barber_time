import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ShellChrome from "./ShellChrome";
import { MeProvider, type Me } from "./MeContext";
import LoadingOverlay from "@/app/components/LoadingOverlay";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function MeLoader({ children }: { children: React.ReactNode }) {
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

  const me: Me | null = res.ok ? await res.json() : null;

  return (
    <MeProvider me={me}>
      <ShellChrome>{children}</ShellChrome>
    </MeProvider>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<LoadingOverlay />}>
      <MeLoader>{children}</MeLoader>
    </Suspense>
  );
}
