"use client";

import { createCachedContext } from "@/app/(shell)/contexts/createCachedContext";
import { apiFetch } from "@/app/lib/apiFetch";

export type Me = {
  name: string;
  email: string;
  permissions: string[];
  barbershopLinks: { barbershopId: string }[];
};

async function fetchMe(): Promise<Me | null> {
  const res = await apiFetch("/api/auth/me");
  return res.ok ? res.json() : null;
}

const { Provider, useCachedContext } = createCachedContext<Me>({ fetch: fetchMe });

export function MeProvider({
  me,
  updatedAt,
  children,
}: {
  me: Me | null;
  updatedAt: string | null;
  children: React.ReactNode;
}) {
  return (
    <Provider data={me} updatedAt={updatedAt}>
      {children}
    </Provider>
  );
}

export function useMe() {
  const { data } = useCachedContext();
  return data;
}
