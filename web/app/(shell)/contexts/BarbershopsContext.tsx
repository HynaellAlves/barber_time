"use client";

import { useMe } from "@/app/(shell)/contexts/MeContext";
import { createCachedContext } from "@/app/(shell)/contexts/createCachedContext";
import { apiFetch } from "@/app/lib/apiFetch";

export type Barbearia = {
  id: string;
  nome: string;
};

export type BarbershopsData = {
  totalBarbearias: number;
  barbearias: Barbearia[];
};

async function fetchBarbershops(): Promise<BarbershopsData | null> {
  const res = await apiFetch("/api/barbershops");
  if (!res.ok) return null;
  const barbearias = await res.json();
  return { totalBarbearias: barbearias.length, barbearias };
}

const { Provider, useContextoComCache } = createCachedContext<BarbershopsData>({
  buscar: fetchBarbershops,
});

export function BarbershopsProvider({
  barbeariasDados,
  atualizadoEm,
  children,
}: {
  barbeariasDados: BarbershopsData | null;
  atualizadoEm: string | null;
  children: React.ReactNode;
}) {
  return (
    <Provider dados={barbeariasDados} atualizadoEm={atualizadoEm}>
      {children}
    </Provider>
  );
}

export function useBarbershops() {
  const me = useMe();
  const temPermissao = me?.permissions.includes("barbershops.read") ?? false;
  const { dados, atualizadoEm, setDados, invalidar } = useContextoComCache(temPermissao);

  return {
    barbeariasDados: dados,
    atualizadoEm,
    setBarbershopsData: setDados,
    invalidar,
  };
}
