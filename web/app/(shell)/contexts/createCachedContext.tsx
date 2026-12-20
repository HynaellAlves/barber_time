"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { isExpired } from "@/app/lib/cache";

type CachedContextValue<T> = {
  data: T | null;
  updatedAt: string | null;
  setData: (next: T) => void;
  invalidate: () => void;
};

// Chave unica e compartilhada por todos os contexts com cache: qualquer
// invalidacao em qualquer aba forca refetch em todas as outras abas, sem
// distincao de qual contexto mudou (simplicidade sobre granularidade). O
// value gravado e um timestamp (nao um booleano): a fonte de verdade e so
// o disparo do evento `storage`, mas um timestamp garante que cada chamada
// de invalidate() sempre muda o value, mesmo em invalidacoes consecutivas
// (o evento so dispara quando o value muda de fato).
const CROSS_TAB_INVALIDATION_KEY = "createCachedContext:invalidated";

/**
 * Cria um par Provider/hook com cache por TTL (ver `isExpired`), sync de
 * props no render (sem useEffect) e `invalidate()` para forçar refetch
 * imediato — mecanismo compartilhado por todos os contexts com cache.
 * `invalidate()` também propaga via localStorage + evento `storage`, para
 * outras abas do mesmo navegador invalidarem seus próprios caches.
 */
export function createCachedContext<T>(options: { fetch: () => Promise<T | null> }) {
  const Context = createContext<CachedContextValue<T> | null>(null);

  const NO_CONTEXT: CachedContextValue<T> = {
    data: null,
    updatedAt: null,
    setData: () => {},
    invalidate: () => {},
  };

  function Provider({
    data: initialData,
    updatedAt: initialUpdatedAt,
    children,
  }: {
    data: T | null;
    updatedAt: string | null;
    children: React.ReactNode;
  }) {
    const [data, setDataState] = useState(initialData);
    const [updatedAt, setUpdatedAt] = useState(initialUpdatedAt);
    const [previousProps, setPreviousProps] = useState({
      data: initialData,
      updatedAt: initialUpdatedAt,
    });

    if (previousProps.data !== initialData || previousProps.updatedAt !== initialUpdatedAt) {
      setPreviousProps({ data: initialData, updatedAt: initialUpdatedAt });
      setDataState(initialData);
      setUpdatedAt(initialUpdatedAt);
    }

    function setData(next: T) {
      setDataState(next);
      setUpdatedAt(new Date().toISOString());
    }

    function invalidate() {
      setUpdatedAt(null);
      try {
        localStorage.setItem(CROSS_TAB_INVALIDATION_KEY, new Date().toISOString());
      } catch {
        // localStorage indisponivel (ex.: modo privado); invalidacao local ja ocorreu.
      }
    }

    useEffect(() => {
      function onStorageChange(e: StorageEvent) {
        if (e.key === CROSS_TAB_INVALIDATION_KEY) {
          setUpdatedAt(null);
        }
      }
      window.addEventListener("storage", onStorageChange);
      return () => window.removeEventListener("storage", onStorageChange);
    }, []);

    return (
      <Context.Provider value={{ data, updatedAt, setData, invalidate }}>
        {children}
      </Context.Provider>
    );
  }

  function useCachedContext(active: boolean = true) {
    const { data, updatedAt, setData, invalidate } = useContext(Context) ?? NO_CONTEXT;

    useEffect(() => {
      if (!active || !isExpired(updatedAt)) return;

      options
        .fetch()
        .then((result) => {
          if (result) setData(result);
        })
        .catch(() => {});
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [updatedAt, active]);

    return {
      data: active ? data : null,
      updatedAt: active ? updatedAt : null,
      setData,
      invalidate,
    };
  }

  return { Provider, useCachedContext };
}
