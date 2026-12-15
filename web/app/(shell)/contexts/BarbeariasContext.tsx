"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { estaExpirado } from "@/app/lib/cache";
import { useMe } from "@/app/(shell)/contexts/MeContext";

export type Barbearia = {
  id: string;
  nome: string;
};

export type BarbeariasDados = {
  totalBarbearias: number;
  barbearias: Barbearia[];
};

type BarbeariasContextValue = {
  barbeariasDados: BarbeariasDados | null;
  atualizadoEm: string | null;
  setBarbeariasDados: (dados: BarbeariasDados) => void;
};

const BarbeariasContext = createContext<BarbeariasContextValue | null>(null);

const SEM_CONTEXTO: BarbeariasContextValue = {
  barbeariasDados: null,
  atualizadoEm: null,
  setBarbeariasDados: () => {},
};

export function BarbeariasProvider({
  barbeariasDados: barbeariasDadosInicial,
  atualizadoEm: atualizadoEmInicial,
  children,
}: {
  barbeariasDados: BarbeariasDados | null;
  atualizadoEm: string | null;
  children: React.ReactNode;
}) {
  const [barbeariasDados, setBarbeariasDadosState] = useState(barbeariasDadosInicial);
  const [atualizadoEm, setAtualizadoEm] = useState(atualizadoEmInicial);
  const [propsAnteriores, setPropsAnteriores] = useState({
    barbeariasDados: barbeariasDadosInicial,
    atualizadoEm: atualizadoEmInicial,
  });

  if (
    propsAnteriores.barbeariasDados !== barbeariasDadosInicial ||
    propsAnteriores.atualizadoEm !== atualizadoEmInicial
  ) {
    setPropsAnteriores({ barbeariasDados: barbeariasDadosInicial, atualizadoEm: atualizadoEmInicial });
    setBarbeariasDadosState(barbeariasDadosInicial);
    setAtualizadoEm(atualizadoEmInicial);
  }

  function setBarbeariasDados(novo: BarbeariasDados) {
    setBarbeariasDadosState(novo);
    setAtualizadoEm(new Date().toISOString());
  }

  return (
    <BarbeariasContext.Provider value={{ barbeariasDados, atualizadoEm, setBarbeariasDados }}>
      {children}
    </BarbeariasContext.Provider>
  );
}

export function useBarbearias() {
  const me = useMe();
  const { barbeariasDados, atualizadoEm, setBarbeariasDados } =
    useContext(BarbeariasContext) ?? SEM_CONTEXTO;
  const temPermissao = me?.permissoes.includes("barbearias.ler") ?? false;

  useEffect(() => {
    if (!temPermissao || !estaExpirado(atualizadoEm)) return;

    fetch("/api/barbearias")
      .then((res) => (res.ok ? res.json() : null))
      .then((barbearias) => {
        if (barbearias) {
          setBarbeariasDados({ totalBarbearias: barbearias.length, barbearias });
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atualizadoEm, temPermissao]);

  return {
    barbeariasDados: temPermissao ? barbeariasDados : null,
    atualizadoEm: temPermissao ? atualizadoEm : null,
    setBarbeariasDados,
  };
}
