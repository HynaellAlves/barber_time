export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const res = await (init ? fetch(input, init) : fetch(input));

  if (res.status === 401) {
    // Funcao utilitaria fora de componentes React, sem acesso a useRouter;
    // navegacao completa forca o AuthGate do layout a reavaliar a sessao.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/login";
  }

  return res;
}
