"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { estaExpirado } from "@/app/lib/cache";

type ContextoComCacheValue<T> = {
  dados: T | null;
  atualizadoEm: string | null;
  setDados: (novo: T) => void;
  invalidar: () => void;
};

// Chave unica e compartilhada por todos os contexts com cache: qualquer
// invalidacao em qualquer aba forca refetch em todas as outras abas, sem
// distincao de qual contexto mudou (simplicidade sobre granularidade). O
// valor gravado e um timestamp (nao um booleano): a fonte de verdade e so
// o disparo do evento `storage`, mas um timestamp garante que cada chamada
// de invalidar() sempre muda o valor, mesmo em invalidacoes consecutivas
// (o evento so dispara quando o valor muda de fato).
const CHAVE_INVALIDACAO_CROSS_TAB = "contextoComCache:invalidado";

/**
 * Cria um par Provider/hook com cache por TTL (ver `estaExpirado`), sync de
 * props no render (sem useEffect) e `invalidar()` para forçar refetch
 * imediato — mecanismo compartilhado por todos os contexts com cache.
 * `invalidar()` também propaga via localStorage + evento `storage`, para
 * outras abas do mesmo navegador invalidarem seus próprios caches.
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
      try {
        localStorage.setItem(CHAVE_INVALIDACAO_CROSS_TAB, new Date().toISOString());
      } catch {
        // localStorage indisponivel (ex.: modo privado); invalidacao local ja ocorreu.
      }
    }

    useEffect(() => {
      function aoMudarStorage(e: StorageEvent) {
        if (e.key === CHAVE_INVALIDACAO_CROSS_TAB) {
          setAtualizadoEm(null);
        }
      }
      window.addEventListener("storage", aoMudarStorage);
      return () => window.removeEventListener("storage", aoMudarStorage);
    }, []);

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
