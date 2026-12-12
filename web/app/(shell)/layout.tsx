import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ShellChrome from "./ShellChrome";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Me = {
  nome: string;
  email: string;
};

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

  return <ShellChrome me={me}>{children}</ShellChrome>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <MeLoader>{children}</MeLoader>
    </Suspense>
  );
}
