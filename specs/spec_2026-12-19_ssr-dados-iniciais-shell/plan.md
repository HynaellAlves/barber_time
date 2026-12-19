# Plano Técnico — SSR dos dados iniciais do shell administrativo

Data: 2026-12-19

## Arquivo alterado

Só `web/app/(shell)/layout.tsx`. Nenhum outro arquivo muda — `MeContext.tsx` e `BarbeariasContext.tsx` já aceitam `me`/`barbeariasDados` e `atualizadoEm` como props; hoje só recebem sempre `null`. `MeProvider` e `BarbeariasProvider` passam a receber o nome exportado (`AuthGate`) para viabilizar teste (ver seção Testes).

## Design

`AuthGate` já faz um `fetch` para `/auth/me` só pra checar `401`. A mudança:

0. **Ajuste confirmado na Etapa 3**: o próprio `fetch` de `/auth/me` passa a ficar dentro de um `try/catch` (hoje não tem — uma falha de rede derrubaria a página). Em caso de falha, cai em `redirect("/login")`, igual ao caso de 401.
1. Reaproveitar essa mesma resposta: se não for `401` e o corpo vier válido, fazer `const me: Me | null = await resMe.json()` (dentro de `try/catch`, pra um JSON malformado não derrubar a página — cai pra `null`, mesmo comportamento de hoje).
2. Com `me` em mãos, checar `me?.permissoes.includes("barbearias.ler")`. Se verdadeiro, fazer um segundo `fetch` para `${API_URL}/barbearias` (mesmo endpoint que `web/app/api/barbearias/route.ts` já chama), também dentro de `try/catch` — qualquer falha (rede, status não-ok, JSON inválido) cai pra `barbeariasDados = null`, preservando o comportamento atual de fallback pro fetch client-side.
3. Montar `barbeariasDados: BarbeariasDados | null` no mesmo formato que `BarbeariasContext.tsx` já produz (`{ totalBarbearias: barbearias.length, barbearias }`).
4. Passar `atualizadoEm` como `new Date().toISOString()` pros dois providers **só quando o respectivo dado foi obtido com sucesso** (senão `null`, que é o que já faz o client cair no refetch de hoje — nenhuma regressão quando a API falha).
5. Essas duas chamadas continuam sequenciais entre si (a segunda depende da permissão vinda da primeira) — mas as duas acontecem **no servidor, antes de qualquer HTML sair**, então não existe espera perceptível pelo usuário como existe hoje no client. Não há tentativa de paralelizar (a dependência é real: não dá pra saber se busca barbearias sem saber a permissão primeiro).

Tipos `Me` e `BarbeariasDados`/`Barbearia` já são exportados por `MeContext.tsx`/`BarbeariasContext.tsx` — só importar, sem duplicar.

`AuthGate` passa a ser exportado (named export, além do uso interno) só para viabilizar o teste descrito abaixo; o export default (`AdminLayout`) continua igual.

## Pseudocódigo do novo `AuthGate`

```tsx
export async function AuthGate({ children }: { children: React.ReactNode }) {
  const token = (await cookies()).get("token")?.value;
  if (!token) redirect("/login");

  let resMe: Response;
  try {
    resMe = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    redirect("/login");
  }
  if (resMe.status === 401) redirect("/login");

  const agora = new Date().toISOString();
  let me: Me | null = null;
  try {
    me = resMe.ok ? await resMe.json() : null;
  } catch {
    me = null;
  }

  let barbeariasDados: BarbeariasDados | null = null;
  if (me?.permissoes.includes("barbearias.ler")) {
    try {
      const resBarbearias = await fetch(`${API_URL}/barbearias`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (resBarbearias.ok) {
        const barbearias = await resBarbearias.json();
        barbeariasDados = { totalBarbearias: barbearias.length, barbearias };
      }
    } catch {
      barbeariasDados = null;
    }
  }

  return (
    <MeProvider me={me} atualizadoEm={me ? agora : null}>
      <BarbeariasProvider barbeariasDados={barbeariasDados} atualizadoEm={barbeariasDados ? agora : null}>
        <ShellChrome>{children}</ShellChrome>
      </BarbeariasProvider>
    </MeProvider>
  );
}
```

## O que não muda

- `MeContext.tsx`, `BarbeariasContext.tsx`, `criarContextoComCache.tsx`: zero alteração. O cache/TTL/invalidação cross-tab client-side continua agindo exatamente igual depois do primeiro render — só muda o que chega nele de início.
- Nenhuma tela consumidora (`PainelInicial.tsx` etc.) precisa de ajuste: elas já leem `useMe()`/`useBarbearias()` normalmente, só que agora esses hooks já nascem com dado real em vez de `null`.
- Nenhuma dependência nova.

## Testes

Novo `web/app/(shell)/layout.test.tsx`:
- Mock de `next/headers` (`cookies`) e `next/navigation` (`redirect`), igual ao padrão já usado em `app/api/auth/me/route.test.ts`.
- Mock de `./contexts/MeContext` e `./contexts/BarbeariasContext` (via `vi.mock`), substituindo `MeProvider`/`BarbeariasProvider` por componentes-espiões que só repassam `children` e registram as props recebidas (`vi.fn()`), pra inspecionar o que cada um recebeu sem depender do mecanismo de cache real.
- Casos:
  - Sem cookie `token` → `redirect("/login")` chamado, nenhum fetch disparado.
  - `/auth/me` retorna 401 → `redirect("/login")` chamado.
  - `/auth/me` lança erro de rede → `redirect("/login")` chamado (novo comportamento confirmado na Etapa 3).
  - `/auth/me` ok, usuário sem `barbearias.ler` → `MeProvider` recebe `me` populado e `atualizadoEm` setado; `BarbeariasProvider` recebe `barbeariasDados: null`; só 1 fetch disparado (não busca barbearias).
  - `/auth/me` ok, usuário com `barbearias.ler` → ambos os providers recebem dado populado e `atualizadoEm` setado; 2 fetches disparados, na ordem certa.
  - `/auth/me` ok mas `/barbearias` falha (status não-ok ou lança) → `BarbeariasProvider` recebe `barbeariasDados: null`, sem quebrar o render.

## Fora de escopo (reafirmando o spec)

- Nenhuma alteração no backend NestJS.
- Nenhuma mudança no mecanismo de cache/TTL/invalidação cross-tab.
- Nenhuma tela migrada ou alterada além do próprio `layout.tsx`.
