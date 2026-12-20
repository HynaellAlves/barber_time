"use client";

import { createCachedContext } from "@/app/(shell)/contexts/createCachedContext";
import { apiFetch } from "@/app/lib/apiFetch";

export type Me = {
  nome: string;
  email: string;
  permissions: string[];
};

async function fetchMe(): Promise<Me | null> {
  const res = await apiFetch("/api/auth/me");
  return res.ok ? res.json() : null;
}

const { Provider, useContextoComCache } = createCachedContext<Me>({ buscar: fetchMe });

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
