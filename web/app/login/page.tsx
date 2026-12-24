"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bricolage_Grotesque } from "next/font/google";
import {
  Eye,
  EyeOff,
  Scissors,
  LogIn,
  Calendar,
  Clock,
  Wallet,
  CalendarCheck,
  Smartphone,
  Store,
  Banknote,
  QrCode,
  Bell,
  Star,
  MapPin,
  Users,
  CreditCard,
  Receipt,
  CalendarDays,
  CalendarClock,
  Sparkles,
  ThumbsUp,
  Heart,
  Gift,
  PhoneCall,
  Mail,
  CheckCircle,
  Timer,
  Users2,
} from "lucide-react";
import Button from "@/app/components/Button";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "600", "800"],
});

const BACKGROUND_ICONS = [
  { Icon: Scissors, top: "8%", left: "10%", size: 54, rotate: -18 },
  { Icon: Calendar, top: "15%", left: "78%", size: 70, rotate: 12 },
  { Icon: Clock, top: "68%", left: "6%", size: 48, rotate: 10 },
  { Icon: Wallet, top: "80%", left: "70%", size: 56, rotate: -8 },
  { Icon: CalendarCheck, top: "40%", left: "88%", size: 60, rotate: -15 },
  { Icon: Smartphone, top: "55%", left: "42%", size: 44, rotate: 20 },
  { Icon: Store, top: "5%", left: "45%", size: 50, rotate: -10 },
  { Icon: Scissors, top: "85%", left: "25%", size: 40, rotate: 25 },
  { Icon: Calendar, top: "30%", left: "22%", size: 38, rotate: -22 },
  { Icon: Clock, top: "10%", left: "62%", size: 36, rotate: 15 },
  { Icon: Banknote, top: "22%", left: "4%", size: 42, rotate: 8 },
  { Icon: QrCode, top: "88%", left: "48%", size: 46, rotate: -12 },
  { Icon: Bell, top: "45%", left: "8%", size: 32, rotate: 18 },
  { Icon: Star, top: "2%", left: "28%", size: 28, rotate: -5 },
  { Icon: MapPin, top: "62%", left: "92%", size: 40, rotate: 10 },
  { Icon: Users, top: "92%", left: "10%", size: 44, rotate: -15 },
  { Icon: CreditCard, top: "35%", left: "60%", size: 50, rotate: 22 },
  { Icon: Receipt, top: "75%", left: "38%", size: 34, rotate: -20 },
  { Icon: CalendarDays, top: "18%", left: "32%", size: 40, rotate: 14 },
  { Icon: CalendarClock, top: "58%", left: "80%", size: 48, rotate: -10 },
  { Icon: Scissors, top: "48%", left: "95%", size: 36, rotate: 30 },
  { Icon: Clock, top: "95%", left: "85%", size: 38, rotate: -18 },
  { Icon: Store, top: "72%", left: "55%", size: 42, rotate: 6 },
  { Icon: Wallet, top: "4%", left: "88%", size: 40, rotate: -25 },
  { Icon: Sparkles, top: "25%", left: "50%", size: 30, rotate: 12 },
  { Icon: ThumbsUp, top: "98%", left: "60%", size: 36, rotate: -8 },
  { Icon: Heart, top: "12%", left: "95%", size: 32, rotate: 20 },
  { Icon: Gift, top: "52%", left: "28%", size: 38, rotate: -14 },
  { Icon: PhoneCall, top: "38%", left: "12%", size: 34, rotate: 10 },
  { Icon: Mail, top: "65%", left: "18%", size: 36, rotate: -6 },
  { Icon: CheckCircle, top: "28%", left: "68%", size: 32, rotate: 16 },
  { Icon: Timer, top: "90%", left: "92%", size: 40, rotate: -20 },
  { Icon: Users2, top: "2%", left: "65%", size: 34, rotate: 8 },
  { Icon: Scissors, top: "60%", left: "65%", size: 44, rotate: -16 },
  { Icon: Calendar, top: "78%", left: "8%", size: 36, rotate: 22 },
  { Icon: Clock, top: "35%", left: "35%", size: 30, rotate: -10 },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.message ?? "Erro ao fazer login.");
        setLoading(false);
        return;
      }

      setEmail("");
      setPassword("");
      setLoading(false);

      const resMe = await fetch("/api/auth/me");
      const me = resMe.ok ? await resMe.json().catch(() => null) : null;
      const permissions: string[] = me?.permissions ?? [];

      if (permissions.includes("home.admin")) {
        router.replace("/admin");
      } else if (permissions.includes("home.barber")) {
        router.replace("/barber");
      } else {
        router.replace("/admin");
      }
    } catch {
      setError("Erro ao fazer login.");
      setLoading(false);
    }
  }

  return (
    <div
      className={`${bricolage.className} relative flex flex-1 items-center justify-center overflow-hidden px-6 [background:linear-gradient(135deg,var(--background)_50%,var(--color-surface)_50%)]`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {BACKGROUND_ICONS.map(({ Icon, top, left, size, rotate }, i) => (
          <Icon
            key={i}
            size={size}
            style={{ top, left, transform: `rotate(${rotate}deg)` }}
            className="absolute text-brand-strong/40"
          />
        ))}
      </div>

      <div className="relative w-full max-w-md rounded-2xl border border-border-subtle bg-background/90 p-10 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand-strong/70 text-brand-strong">
            <Scissors size={22} />
          </div>
          <h1 className="text-xl font-bold leading-tight text-foreground">
            BARBER <span className="text-brand-strong">TIME</span>
          </h1>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          Entre com sua conta para acessar o painel.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4" autoComplete="off">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium text-foreground">
              Email
            </label>
            <input
              id="email"
              className="rounded-md border border-border-subtle bg-background px-3 py-2 text-foreground placeholder-muted-foreground outline-none focus:border-brand focus:ring-1 focus:ring-brand"
              type="email"
              placeholder="voce@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="off"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium text-foreground">
              Senha
            </label>
            <div className="relative">
              <input
                id="password"
                className="w-full rounded-md border border-border-subtle bg-background px-3 py-2 pr-10 text-foreground placeholder-muted-foreground outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                type={showPassword ? "text" : "password"}
                placeholder="Sua senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="off"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <Button
            type="submit"
            icon={LogIn}
            loading={loading}
            className="mt-2 w-full rounded-md !bg-brand-strong py-2.5 text-sm font-medium !text-white hover:!bg-brand-stronger"
          >
            Entrar
          </Button>
        </form>
      </div>
    </div>
  );
}
