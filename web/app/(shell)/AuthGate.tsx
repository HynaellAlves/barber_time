import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ShellChrome from "./ShellChrome";
import { MeProvider, type Me } from "@/app/(shell)/contexts/MeContext";
import { BarbershopsProvider, type BarbershopsData } from "@/app/(shell)/contexts/BarbershopsContext";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function AuthGate({ children }: { children: React.ReactNode }) {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    redirect("/login");
  }

  let resMe: Response;
  try {
    resMe = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    redirect("/login");
  }

  if (resMe.status === 401) {
    redirect("/login");
  }

  const now = new Date().toISOString();

  let me: Me | null = null;
  try {
    me = resMe.ok ? await resMe.json() : null;
  } catch {
    me = null;
  }

  let barbershopsData: BarbershopsData | null = null;
  if (me?.permissions.includes("barbershops.read")) {
    try {
      const resBarbershops = await fetch(`${API_URL}/barbershops`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (resBarbershops.ok) {
        const barbershops = await resBarbershops.json();
        barbershopsData = { totalBarbershops: barbershops.length, barbershops };
      }
    } catch {
      barbershopsData = null;
    }
  }

  return (
    <MeProvider me={me} updatedAt={me ? now : null}>
      <BarbershopsProvider barbershopsData={barbershopsData} updatedAt={barbershopsData ? now : null}>
        <ShellChrome>{children}</ShellChrome>
      </BarbershopsProvider>
    </MeProvider>
  );
}
