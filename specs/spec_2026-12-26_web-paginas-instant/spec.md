# Spec — Silenciar aviso "instant" do Next 16 nas páginas administrativas

## Objetivo

Silenciar o aviso do dev overlay do Next 16 ("Next.js encountered uncached data during a navigation") nas páginas administrativas, sem mudar nenhum comportamento.

## Necessidade

Com `cacheComponents: true` ligado em `next.config.ts`, o Next 16 valida em dev se a navegação pra cada rota é instantânea. Toda página administrativa (`admin/users`, `admin/profiles`, `admin/permissions`, `admin/audit`, `services`, `work-schedule`) busca dados via `AuthGate` (layout compartilhado) com `fetch(..., { cache: "no-store" })`, sem `<Suspense>`/`"use cache"`, bloqueando a navegação — item já registrado em `DEBITOS.md`.

## Pontos afetados

- `web/app/(shell)/layout.tsx` — layout compartilhado por todas as páginas listadas (via `AuthGate`).
- `DEBITOS.md` — remoção do item ao final.

## Fora de escopo

- A solução "de verdade" (adotar `<Suspense>`/`"use cache"` pra deixar a navegação realmente mais rápida) fica fora — aqui só o mínimo (`export const instant = false`), conforme a própria opção já levantada no débito original.
