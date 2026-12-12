# Relatório de validação — Leitura server-side nas páginas do admin

Data: 2026-12-12

## O que foi feito vs. planejado

Executado conforme `plan.md`, com um desvio técnico necessário: o Next.js 16 com `cacheComponents: true` rejeita `export const dynamic`; a leitura dinâmica (`cookies()`/`fetch`) no `(shell)/layout.tsx` precisou ser isolada em um componente interno (`MeLoader`) envolto em `<Suspense>`, em vez de uma diretiva de rota. O comportamento final (redirect para `/login` sem sessão válida) é o mesmo previsto na spec.

## Build

`npm run build` (web): sucesso. Rotas `/admin`, `/admin/barbearias`, `/admin/usuarios` passaram a "Partial Prerender" (shell estático + conteúdo autenticado em streaming).

## Auditoria de dependências

`npm audit --omit=dev` (web): 0 vulnerabilidades.

## Verificação funcional

Testado via curl contra o servidor de desenvolvimento: acesso a `/admin/usuarios` sem cookie de sessão retorna o fluxo de redirect para `/login` (`NEXT_REDIRECT` + meta-refresh), confirmando que a proteção migrou corretamente do tratamento client-side de 401 para o Server Component.

## Pontos de segurança/quebras observados

Nenhum novo. O `proxy.ts` continua protegendo só `/`, como já era o caso antes desta mudança — e não foi alterado, conforme definido na spec.
