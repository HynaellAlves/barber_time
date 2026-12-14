# Relatório — Testes unitários (front e back)

## Etapa 5 — Varredura e Validação

- **Back**: `npm run build` ok; `npm test` → 5 arquivos, 19 testes, todos passando; `npm audit --omit=dev` → 0 vulnerabilidades.
- **Front**: `npm run build` ok; `npm test` (novo) → 3 arquivos, 10 testes, todos passando; `npm audit --omit=dev` → 0 vulnerabilidades.

## Decisões e desvios técnicos
- Backend mantém **Vitest** (não Jest), confirmado com o usuário — o projeto já é ESM-only e usa Vitest desde antes.
- Frontend: Vitest **pinado na mesma major do back (`^4.1.12`)** para evitar conflito de peer dependency no `node_modules` compartilhado do workspace npm (`web` e `api` são workspaces do mesmo monorepo). `@testing-library/jest-dom` fixado em `6.4.7` (a v8 exige Vitest 5+, que colidiria com o pin acima).
- Corrigido durante a execução: import inline `import { X, type Y } from '...'` quebrava o transform do Vitest nos specs de guard (`TypeError: Cannot read properties of undefined (reading 'config')`); resolvido separando em `import { X } from '...'` + `import type { Y } from '...'`.
- Aviso não-bloqueante no `npm test` do front: Vite avisa que `vitest.config.ts` usa sintaxe ESM num arquivo carregado como CommonJS. Não afeta a execução dos testes; pode ser resolvido futuramente adicionando `"type": "module"` ao `package.json` do front, se desejado (fora do escopo desta spec).

## Cobertura desta primeira leva
- Back: `UserPermissaoGuard`, `BarbeariaPermissaoGuard`, `PerfilPermissaoGuard` (mapeamento método/path → ação, incluindo casos path-aware), `PerfilService.create` (normalização de `role`).
- Front: `Button`, `ConfirmModal`, `ToastProvider`/`useToast`.
