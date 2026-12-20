"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Eye, EyeOff, Scissors, LogIn } from "lucide-react";
import Button from "@/app/components/Button";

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
    <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-surface px-6">
      <Image
        src="/login-background.png"
        alt="Interior de uma barbershop"
        fill
        priority
        className="object-cover"
      />
      <div className="absolute inset-0 bg-[#09090b] opacity-70" />

      <div className="relative w-full max-w-md rounded-2xl border border-white/20 bg-white/15 p-10 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand/70 text-brand">
            <Scissors size={22} />
          </div>
          <h1 className="text-xl font-bold leading-tight text-white">
            BARBER <span className="text-brand">TIME</span>
          </h1>
        </div>
        <p className="mt-5 text-sm text-white/70">
          Entre com sua conta para acessar o painel.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4" autoComplete="off">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium text-white/90">
              Email
            </label>
            <input
              id="email"
              className="rounded-md border border-white/30 bg-white/10 px-3 py-2 text-white placeholder-white/50 outline-none focus:border-brand focus:ring-1 focus:ring-brand"
              type="email"
              placeholder="voce@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="off"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium text-white/90">
              Senha
            </label>
            <div className="relative">
              <input
                id="password"
                className="w-full rounded-md border border-white/30 bg-white/10 px-3 py-2 pr-10 text-white placeholder-white/50 outline-none focus:border-brand focus:ring-1 focus:ring-brand"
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
                className="absolute inset-y-0 right-0 flex items-center px-3 text-white/60 hover:text-white cursor-pointer"
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && <p className="text-sm text-red-300">{error}</p>}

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
