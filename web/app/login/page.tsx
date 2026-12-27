import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Bricolage_Grotesque } from "next/font/google";
import LoginForm from "./LoginForm";
import LoadingOverlay from "@/app/components/LoadingOverlay";
import PublicPageBackground, {
  PUBLIC_PAGE_GRADIENT_CLASS,
} from "@/app/components/PublicPageBackground";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "600", "800"],
});

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function LoginGate() {
  const token = (await cookies()).get("token")?.value;

  if (token) {
    let permissions: string[] = [];
    let valid = false;

    try {
      const resMe = await fetch(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (resMe.ok) {
        const me = await resMe.json();
        permissions = me?.permissions ?? [];
        valid = true;
      }
    } catch {
      valid = false;
    }

    if (valid) {
      if (permissions.includes("home.admin")) {
        redirect("/admin");
      } else if (permissions.includes("home.barber")) {
        redirect("/barber");
      } else {
        redirect("/admin");
      }
    }
  }

  return <LoginForm />;
}

export default function LoginPage() {
  return (
    <div
      className={`${bricolage.className} relative flex flex-1 items-center justify-center overflow-hidden px-6 ${PUBLIC_PAGE_GRADIENT_CLASS}`}
    >
      <PublicPageBackground densidade="esparsa" className="sm:hidden" />
      <PublicPageBackground densidade="normal" className="hidden sm:block" />

      <Suspense fallback={<LoadingOverlay />}>
        <LoginGate />
      </Suspense>
    </div>
  );
}
