"use client";

import { useMe } from "@/app/(shell)/contexts/MeContext";
import { createCachedContext } from "@/app/(shell)/contexts/createCachedContext";
import { apiFetch } from "@/app/lib/apiFetch";

export type Barbershop = {
  id: string;
  name: string;
};

export type BarbershopsData = {
  totalBarbershops: number;
  barbershops: Barbershop[];
};

async function fetchBarbershops(): Promise<BarbershopsData | null> {
  const res = await apiFetch("/api/barbershops");
  if (!res.ok) return null;
  const barbershops = await res.json();
  return { totalBarbershops: barbershops.length, barbershops };
}

const { Provider, useCachedContext } = createCachedContext<BarbershopsData>({
  fetch: fetchBarbershops,
});

export function BarbershopsProvider({
  barbershopsData,
  updatedAt,
  children,
}: {
  barbershopsData: BarbershopsData | null;
  updatedAt: string | null;
  children: React.ReactNode;
}) {
  return (
    <Provider data={barbershopsData} updatedAt={updatedAt}>
      {children}
    </Provider>
  );
}

export function useBarbershops() {
  const me = useMe();
  const hasPermission = me?.permissions.includes("barbershops.read") ?? false;
  const { data, updatedAt, setData, invalidate } = useCachedContext(hasPermission);

  return {
    barbershopsData: data,
    updatedAt,
    setBarbershopsData: setData,
    invalidate,
  };
}
