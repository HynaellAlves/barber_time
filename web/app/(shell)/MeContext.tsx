"use client";

import { createContext, useContext } from "react";

export type Me = {
  nome: string;
  email: string;
  permissoes: string[];
};

const MeContext = createContext<Me | null>(null);

export function MeProvider({
  me,
  children,
}: {
  me: Me | null;
  children: React.ReactNode;
}) {
  return <MeContext.Provider value={me}>{children}</MeContext.Provider>;
}

export function useMe() {
  return useContext(MeContext);
}
