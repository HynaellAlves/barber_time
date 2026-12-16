export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const res = await (init ? fetch(input, init) : fetch(input));

  if (res.status === 401) {
    // Funcao utilitaria fora de componentes React, sem acesso a useRouter;
    // navegacao completa forca o AuthGate do layout a reavaliar a sessao.
    // replace (nao href/assign) para o "voltar" do navegador nao retornar a uma pagina sem sessao valida.
    window.location.replace("/login");
  }

  return res;
}
