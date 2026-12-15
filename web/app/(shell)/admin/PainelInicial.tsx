"use client";

import Link from "next/link";
import { Store } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useBarbearias } from "@/app/(shell)/contexts/BarbeariasContext";
import { NAV_ITEMS } from "@/app/navItems";
import PageHeader from "@/app/components/PageHeader";
import StatCard from "@/app/components/StatCard";

export default function PainelInicial() {
  const me = useMe();
  const { barbeariasDados } = useBarbearias();
  const itens = NAV_ITEMS.filter(
    (item) => item.href !== "/admin" && (!item.permissao || me?.permissoes.includes(item.permissao)),
  );

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="PAINEL ADMINISTRATIVO"
        titulo={`Bem-vindo${me ? `, ${me.nome.split(" ")[0]}` : ""}`}
        descricao="Escolha uma tela para começar."
      />

      <div className="grid grid-cols-1 gap-4 min-[950px]:grid-cols-3">
        {barbeariasDados && (
          <StatCard
            icon={Store}
            value={barbeariasDados.totalBarbearias}
            label="TOTAL DE BARBEARIAS"
            description="Unidades cadastradas na plataforma."
          />
        )}
      </div>

      <div className="flex flex-col items-center justify-center py-8">
        <div className="flex flex-wrap justify-center gap-3">
          {itens.map((item) => {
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
                  {item.descricao}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
