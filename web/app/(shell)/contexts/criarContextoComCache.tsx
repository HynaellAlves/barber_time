"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { estaExpirado } from "@/app/lib/cache";

type ContextoComCacheValue<T> = {
  dados: T | null;
  atualizadoEm: string | null;
  setDados: (novo: T) => void;
  invalidar: () => void;
};

/**
 * Cria um par Provider/hook com cache por TTL (ver `estaExpirado`), sync de
 * props no render (sem useEffect) e `invalidar()` para forçar refetch
 * imediato — mecanismo compartilhado por todos os contexts com cache.
 */
export function criarContextoComCache<T>(opcoes: { buscar: () => Promise<T | null> }) {
  const Contexto = createContext<ContextoComCacheValue<T> | null>(null);

  const SEM_CONTEXTO: ContextoComCacheValue<T> = {
    dados: null,
    atualizadoEm: null,
    setDados: () => {},
    invalidar: () => {},
  };

  function Provider({
    dados: dadosInicial,
    atualizadoEm: atualizadoEmInicial,
    children,
  }: {
    dados: T | null;
    atualizadoEm: string | null;
    children: React.ReactNode;
  }) {
    const [dados, setDadosState] = useState(dadosInicial);
    const [atualizadoEm, setAtualizadoEm] = useState(atualizadoEmInicial);
    const [propsAnteriores, setPropsAnteriores] = useState({
      dados: dadosInicial,
      atualizadoEm: atualizadoEmInicial,
    });

    if (propsAnteriores.dados !== dadosInicial || propsAnteriores.atualizadoEm !== atualizadoEmInicial) {
      setPropsAnteriores({ dados: dadosInicial, atualizadoEm: atualizadoEmInicial });
      setDadosState(dadosInicial);
      setAtualizadoEm(atualizadoEmInicial);
    }

    function setDados(novo: T) {
      setDadosState(novo);
      setAtualizadoEm(new Date().toISOString());
    }

    function invalidar() {
      setAtualizadoEm(null);
    }

    return (
      <Contexto.Provider value={{ dados, atualizadoEm, setDados, invalidar }}>
        {children}
      </Contexto.Provider>
    );
  }

  function useContextoComCache(ativo: boolean = true) {
    const { dados, atualizadoEm, setDados, invalidar } = useContext(Contexto) ?? SEM_CONTEXTO;

    useEffect(() => {
      if (!ativo || !estaExpirado(atualizadoEm)) return;

      opcoes
        .buscar()
        .then((resultado) => {
          if (resultado) setDados(resultado);
        })
        .catch(() => {});
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [atualizadoEm, ativo]);

    return {
      dados: ativo ? dados : null,
      atualizadoEm: ativo ? atualizadoEm : null,
      setDados,
      invalidar,
    };
  }

  return { Provider, useContextoComCache };
}
