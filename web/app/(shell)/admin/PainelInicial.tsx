"use client";

import Link from "next/link";
import { Store } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useBarbershops } from "@/app/(shell)/contexts/BarbershopsContext";
import { NAV_ITEMS } from "@/app/navItems";
import PageHeader from "@/app/components/PageHeader";
import StatCard from "@/app/components/StatCard";

export default function PainelInicial() {
  const me = useMe();
  const { barbershopsData } = useBarbershops();
  const items = NAV_ITEMS.filter((item) => {
    if (item.href === "/admin") return false;
    if (!item.permission) return true;
    const required = Array.isArray(item.permission) ? item.permission : [item.permission];
    return required.some((permission) => me?.permissions.includes(permission));
  });

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <PageHeader
        eyebrow="PAINEL ADMINISTRATIVO"
        title={`Bem-vindo${me ? `, ${me.name.split(" ")[0]}` : ""}`}
        description="Escolha uma tela para começar."
      />

      <div className="grid grid-cols-1 gap-4 min-[950px]:grid-cols-3">
        {barbershopsData && (
          <StatCard
            icon={Store}
            value={barbershopsData.totalBarbershops}
            label="TOTAL DE BARBEARIAS"
            description="Unidades cadastradas na plataforma."
          />
        )}
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,13rem)] justify-start gap-3 py-8">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex aspect-square w-48 flex-col items-center justify-center gap-3 rounded-2xl border border-border-subtle bg-muted-bg p-5 text-center text-muted-foreground shadow-sm transition-colors hover:border-brand hover:bg-brand hover:text-surface sm:w-52"
            >
              <Icon size={36} />
              <span className="text-base font-semibold text-foreground group-hover:text-surface">{item.label}</span>
              <span className="text-xs text-muted-foreground group-hover:text-surface/80">
                {item.description}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
