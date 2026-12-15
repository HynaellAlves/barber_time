# Plano — Testes para cache/fallback dos contexts e rotas proxy

## Arquivos novos

1. `web/app/lib/cache.test.ts`
2. `web/app/(shell)/MeContext.test.tsx`
3. `web/app/(shell)/BarbeariasContext.test.tsx`
4. `web/app/api/auth/me/route.test.ts`
5. `web/app/api/barbearias/route.test.ts`

Nenhum arquivo de produção é alterado.

## 1. `cache.test.ts`
Puro, sem mocks. Usa `vi.useFakeTimers()`/`Date.now()` real ou calcula timestamps via
`new Date(Date.now() - X).toISOString()`. Casos descritos na spec (null → expirado; agora →
não expirado; 5min+1ms → expirado; 4min59s → não expirado).

## 2. `MeContext.test.tsx`
- Mocka `global.fetch` com `vi.fn()` antes de cada teste (`vi.stubGlobal("fetch", ...)` ou
  atribuição direta a `global.fetch`), restaura em `afterEach`.
- Componente de apoio `Leitor()` que chama `useMe()` e renderiza `JSON.stringify(me)` (ou
  `me?.nome`) para inspecionar via `screen`.
- Caso "cache válido": renderiza `<MeProvider me={meFixture} atualizadoEm={new Date().toISOString()}>`,
  espera (`await waitFor` ou simplesmente checa síncrono + um `act` flush) e afirma que `fetch` não
  foi chamado.
- Caso "cache ausente/expirado": `atualizadoEm={null}` (ou timestamp antigo). Mock do fetch resolve
  com `{ ok: true, json: async () => novoMe }`. Usa `waitFor(() => expect(screen.getByText(...)))`
  para confirmar que o texto renderizado reflete `novoMe` após o fetch resolver, e que `fetch` foi
  chamado com `"/api/auth/me"`.
- Caso "fetch falha": mock rejeita (`mockRejectedValueOnce`) ou resolve com `ok: false`; afirma que
  o `me` exibido continua sendo o inicial (não vira `null` nem lança erro não tratado) — aguardar
  com `waitFor` que o fetch tenha sido chamado e então reafirmar o texto inalterado.
- Caso "fora do provider": renderiza `<Leitor />` sem `MeProvider`; afirma texto equivalente a
  "sem usuário" (ou `null`). Mocka fetch para não quebrar (resolve algo neutro), já que
  `SEM_CONTEXTO.atualizadoEm` é `null` e o hook tentará buscar mesmo assim.

## 3. `BarbeariasContext.test.tsx`
- Mesmo padrão de mock de `fetch`.
- Precisa envolver `<MeProvider>` + `<BarbeariasProvider>` juntos, já que `useBarbearias()` chama
  `useMe()` internamente.
- Helper `renderComContexto({ me, atualizadoEmMe, barbeariasDados, atualizadoEmBarbearias })` que
  monta o par de providers e um componente leitor que mostra `barbeariasDados` via `useBarbearias()`.
- Caso "sem permissão": `me.permissoes` sem `"barbearias.ler"`; mesmo com `barbeariasDados` inicial
  preenchido no provider, o hook deve expor `null`; `fetch("/api/barbearias")` nunca é chamado.
- Caso "com permissão, cache válido": `atualizadoEmBarbearias` recente; `fetch` não é chamado para
  barbearias (pode ser chamado para `/api/auth/me` dependendo do `atualizadoEmMe` passado — manter
  esse também válido para isolar o teste).
- Caso "com permissão, cache expirado/ausente": mock de fetch resolve array de barbearias; afirma
  que o hook passa a expor `{ totalBarbearias, barbearias }` após o fetch.
- Caso "mudança de permissão entre renders": usa `rerender` passando um `me` diferente (sem →
  com permissão) e confirma que o fetch de barbearias só dispara depois da mudança.

## 4 e 5. Rotas proxy (`route.test.ts`)
- Mocka `next/headers`: `vi.mock("next/headers", () => ({ cookies: vi.fn() }))`, e em cada teste
  configura `cookies` para retornar um objeto com `get(name)` (síncrono ou `Promise`, já que o
  código faz `await cookies()`).
- Mocka `global.fetch` para simular a resposta da API NestJS.
- Caso "sem cookie": `cookies().get("token")` retorna `undefined`; chama `GET()`; afirma
  `status === 401` e corpo `{ message: "Não autenticado." }`; afirma que `fetch` não foi chamado.
- Caso "com cookie": `get("token")` retorna um valor fixo; mock de `fetch` resolve com
  `{ status: 200, json: async () => ({ ...dadosFixture }) }`; afirma que `fetch` foi chamado com a
  URL esperada (`${API_URL}/auth/me` ou `${API_URL}/barbearias`) e `headers.Authorization` igual a
  `Bearer <token>`; afirma que a resposta do route handler repassa `status` e corpo.
- `NEXT_PUBLIC_API_URL`: usar o valor já definido no ambiente de teste, ou, se ausente, setar via
  `vi.stubEnv` antes do `import` da rota (import dinâmico dentro do teste, já que a constante é lida
  no load do módulo).

## Observações técnicas
- Como os módulos de rota leem `API_URL` no escopo do módulo (não dentro da função), os testes
  precisam garantir a env var antes do `import` — usar `vi.resetModules()` + `await import(...)`
  dentro de cada teste, ou uma única env fixa via `vitest.setup.ts`/`.env.test` se já houver uma
  consistente nos outros testes (a verificar; não há rotas testadas hoje, então este padrão é novo
  neste projeto).
- Nenhuma mudança em `vitest.config.ts` ou `vitest.setup.ts` é necessária — os mocks ficam locais a
  cada arquivo de teste.

## Critério de pronto
- 5 arquivos de teste novos, todos passando em `npm test` (web).
- Suite completa do projeto (web + api) continua 100% verde.
