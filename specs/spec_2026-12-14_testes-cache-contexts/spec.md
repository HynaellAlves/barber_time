# Spec — Testes para cache/fallback dos contexts e rotas proxy

## Objetivo
Cobrir com testes automatizados (Vitest + Testing Library) o código introduzido na feature de
cache/fallback/TTL dos contexts (`spec_2026-12-14_cache-contexts`), que hoje não tem nenhum teste:

1. `web/app/lib/cache.ts` — helper puro (`CACHE_TTL_MS`, `estaExpirado`).
2. `web/app/(shell)/MeContext.tsx` — `MeProvider`/`useMe()`.
3. `web/app/(shell)/BarbeariasContext.tsx` — `BarbeariasProvider`/`useBarbearias()`.
4. `web/app/api/auth/me/route.ts` — proxy `GET`.
5. `web/app/api/barbearias/route.ts` — proxy `GET` (o `POST` já existia antes desta feature e
   também não tem teste; ficará fora de escopo, a menos que o levantamento aponte o contrário).

## Escopo

### 1. `cache.ts` (teste unitário puro, sem React)
- `estaExpirado(null)` → `true`.
- `estaExpirado(<agora>)` → `false`.
- `estaExpirado(<agora - 5min - 1ms>)` → `true` (expirado).
- `estaExpirado(<agora - 4min59s>)` → `false` (ainda válido, perto do limite).

### 2. `useMe()` / `MeProvider`
- Com `atualizadoEm` válido (não expirado) vindo como prop inicial: **não** chama `fetch`, retorna o
  `me` inicial.
- Com `atualizadoEm` nulo (ausente/falha no servidor): chama `fetch("/api/auth/me")` uma vez e,
  ao resolver com sucesso, atualiza o valor retornado pelo hook.
- Com `atualizadoEm` expirado (mais de 5min): mesmo comportamento do caso anterior (busca de novo).
- Se o `fetch` falhar (rejeita ou retorna não-ok): o hook não quebra, mantém o `me` anterior (não
  decide gravar `null`/erro no context).
- Fora do `MeProvider` (contexto ausente): `useMe()` retorna `null` e não tenta buscar (usa
  `SEM_CONTEXTO`, cujo `atualizadoEm` é `null` — isso já dispararia `estaExpirado`, então validar
  que o fetch realmente dispara aqui também, com o `setMe` no-op não quebrando nada).

### 3. `useBarbearias()` / `BarbeariasProvider`
- Sem permissão `barbearias.ler` no `me` (de um `MeProvider` envolvente): `barbeariasDados` e
  `atualizadoEm` retornados são sempre `null`, mesmo que o context interno tenha dado; **não**
  dispara `fetch`.
- Com permissão e cache válido: não dispara `fetch`, retorna os dados iniciais.
- Com permissão e cache ausente/expirado: dispara `fetch("/api/barbearias")`, e ao resolver,
  atualiza `barbeariasDados` para `{ totalBarbearias, barbearias }`.
- Mudança de permissão (ex.: `me` muda de "sem permissão" para "com permissão" entre renders):
  passa a buscar se antes não buscava.

### 4. Rotas proxy (`GET /api/auth/me`, `GET /api/barbearias`)
- Sem cookie `token`: retorna `401` com `{ message: "Não autenticado." }`, sem chamar `fetch` para
  a API NestJS.
- Com cookie `token`: chama a API (`fetch` mockado) com header `Authorization: Bearer <token>` e
  repassa o `status`/corpo da resposta da API.

## Fora de escopo
- Qualquer teste do `POST /api/barbearias` (pré-existente, fora do objeto desta spec).
- Testes de integração ponta-a-ponta (navegador real); tudo roda mockando `fetch` e `next/headers`.
- Alterações no código de produção — esta spec é só de testes novos.

## Critério de pronto
- `npm test` (web) passa, incluindo os novos arquivos de teste.
- Nenhum teste existente foi alterado (apenas arquivos novos).
