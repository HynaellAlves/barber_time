# Spec — Testes unitários (front e back)

## Objetivo
Adicionar testes unitários automatizados para front (Next.js/web) e back (NestJS/api).

## Achado do levantamento
- **Back**: já usa **Vitest** (`api/vitest.config.ts`, `npm test`), não Jest — confirmado com o usuário que o Vitest é mantido (projeto é ESM-only). Falta é escrever os testes unitários em si; hoje só existe `test/app.e2e-spec.ts` (e2e).
- **Front**: não há test runner configurado hoje. Será adicionado **Vitest** + `@testing-library/react` + `jsdom` (padrão para Next.js/React com Vitest).

## Escopo inicial (primeira leva de testes, não cobertura total)

### Back — unitários de lógica pura/guards (sem banco)
- `user-permissao.guard.ts`: mapeamento método→ação, incluindo o caso path-aware `desativar`/`reativar`.
- `perfil-permissao.guard.ts`: mapeamento método→ação, incluindo o caso path-aware `/permissoes`.
- `barbearia-permissao.guard.ts`: mapeamento método→ação.
- `perfil.service.ts`: normalização de `nome` → `role` no `create()` (espaços→`_`, uppercase).

### Front — unitários de componentes/lógica pura
- `Button.tsx`: renderiza `children`, estado `carregando` troca para spinner e desabilita, `icon` aparece só quando não carregando.
- `ConfirmModal.tsx`: chama `onConfirm`/`onClose` corretamente.
- `ToastProvider.tsx`: `useToast()` adiciona/remove toast.

## Fora de escopo
- Testes de integração/e2e novos (já existe `app.e2e-spec.ts` no back; não mexer nele agora).
- Cobertura de 100% ou de todos os componentes/serviços — primeira leva cobre os itens acima; o restante é incremental depois.
- Configurar CI para rodar os testes automaticamente (pode ser pedido depois).
