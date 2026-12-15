"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { estaExpirado } from "@/app/lib/cache";

export type Me = {
  nome: string;
  email: string;
  permissoes: string[];
};

type MeContextValue = {
  me: Me | null;
  atualizadoEm: string | null;
  setMe: (me: Me) => void;
};

const MeContext = createContext<MeContextValue | null>(null);

const SEM_CONTEXTO: MeContextValue = {
  me: null,
  atualizadoEm: null,
  setMe: () => {},
};

export function MeProvider({
  me: meInicial,
  atualizadoEm: atualizadoEmInicial,
  children,
}: {
  me: Me | null;
  atualizadoEm: string | null;
  children: React.ReactNode;
}) {
  const [me, setMeState] = useState(meInicial);
  const [atualizadoEm, setAtualizadoEm] = useState(atualizadoEmInicial);
  const [propsAnteriores, setPropsAnteriores] = useState({
    me: meInicial,
    atualizadoEm: atualizadoEmInicial,
  });

  if (propsAnteriores.me !== meInicial || propsAnteriores.atualizadoEm !== atualizadoEmInicial) {
    setPropsAnteriores({ me: meInicial, atualizadoEm: atualizadoEmInicial });
    setMeState(meInicial);
    setAtualizadoEm(atualizadoEmInicial);
  }

  function setMe(novo: Me) {
    setMeState(novo);
    setAtualizadoEm(new Date().toISOString());
  }

  return (
    <MeContext.Provider value={{ me, atualizadoEm, setMe }}>{children}</MeContext.Provider>
  );
}

export function useMe() {
  const { me, atualizadoEm, setMe } = useContext(MeContext) ?? SEM_CONTEXTO;

  useEffect(() => {
    if (!estaExpirado(atualizadoEm)) return;

    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((dados) => {
        if (dados) setMe(dados);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atualizadoEm]);

  return me;
}
