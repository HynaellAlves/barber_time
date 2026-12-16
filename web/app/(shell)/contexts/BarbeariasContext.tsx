"use client";

import { useMe } from "@/app/(shell)/contexts/MeContext";
import { criarContextoComCache } from "@/app/(shell)/contexts/criarContextoComCache";
import { apiFetch } from "@/app/lib/apiFetch";

export type Barbearia = {
  id: string;
  nome: string;
};

export type BarbeariasDados = {
  totalBarbearias: number;
  barbearias: Barbearia[];
};

async function buscarBarbearias(): Promise<BarbeariasDados | null> {
  const res = await apiFetch("/api/barbearias");
  if (!res.ok) return null;
  const barbearias = await res.json();
  return { totalBarbearias: barbearias.length, barbearias };
}

const { Provider, useContextoComCache } = criarContextoComCache<BarbeariasDados>({
  buscar: buscarBarbearias,
});

export function BarbeariasProvider({
  barbeariasDados,
  atualizadoEm,
  children,
}: {
  barbeariasDados: BarbeariasDados | null;
  atualizadoEm: string | null;
  children: React.ReactNode;
}) {
  return (
    <Provider dados={barbeariasDados} atualizadoEm={atualizadoEm}>
      {children}
    </Provider>
  );
}

export function useBarbearias() {
  const me = useMe();
  const temPermissao = me?.permissoes.includes("barbearias.ler") ?? false;
  const { dados, atualizadoEm, setDados, invalidar } = useContextoComCache(temPermissao);

  return {
    barbeariasDados: dados,
    atualizadoEm,
    setBarbeariasDados: setDados,
    invalidar,
  };
}
