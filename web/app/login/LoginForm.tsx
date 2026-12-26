"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Scissors, LogIn } from "lucide-react";
import Button from "@/app/components/Button";
import { InputEmail, InputSenha } from "@/app/components/Input";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="relative w-full max-w-md rounded-2xl border border-border-subtle bg-background/90 p-10 shadow-2xl backdrop-blur-xl">
      <Link href="/" className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand-strong/70 text-brand-strong">
          <Scissors size={22} />
        </div>
        <h1 className="text-xl font-bold leading-tight text-foreground">
          BARBER <span className="text-brand-strong">TIME</span>
        </h1>
      </Link>
      <p className="mt-5 text-sm text-muted-foreground">
        Entre com sua conta para acessar o painel.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4" autoComplete="off">
        <InputEmail
          label="E-mail"
          value={email}
          onChange={setEmail}
          placeholder="voce@email.com"
          required
        />

        <InputSenha
          label="Senha"
          value={password}
          onChange={setPassword}
          placeholder="Sua senha"
          required
        />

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
  );
}
