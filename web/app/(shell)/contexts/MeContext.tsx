"use client";

import { criarContextoComCache } from "@/app/(shell)/contexts/criarContextoComCache";
import { apiFetch } from "@/app/lib/apiFetch";

export type Me = {
  nome: string;
  email: string;
  permissoes: string[];
};

async function buscarMe(): Promise<Me | null> {
  const res = await apiFetch("/api/auth/me");
  return res.ok ? res.json() : null;
}

const { Provider, useContextoComCache } = criarContextoComCache<Me>({ buscar: buscarMe });

export function MeProvider({
  me,
  atualizadoEm,
  children,
}: {
  me: Me | null;
  atualizadoEm: string | null;
  children: React.ReactNode;
}) {
  return (
    <Provider dados={me} atualizadoEm={atualizadoEm}>
      {children}
    </Provider>
  );
}

export function useMe() {
  const { dados } = useContextoComCache();
  return dados;
}
