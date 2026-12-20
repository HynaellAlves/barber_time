"use client";

import { createContext, useContext } from "react";

const SomenteLeituraContext = createContext(false);

export function useSomenteLeitura(): boolean {
  return useContext(SomenteLeituraContext);
}

export { SomenteLeituraContext };
