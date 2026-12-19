# Relatório — Etapa 5 (Varredura e Validação)

Data: 2026-12-19

## Fidelidade plano vs. implementação

Implementado exatamente conforme `plan.md`:

- `web/proxy.ts`: `matcher` expandido para `["/", "/api/:path*"]`; novo ramo trata `/api/*`, excluindo `/api/auth/login` e `/api/auth/logout` da checagem, devolvendo JSON `401` quando falta token nas demais rotas de API. Comportamento de `"/"` inalterado.
- Os 16 handlers (11 arquivos) tiveram só o bloco `if (!token) return 401` removido, mantendo a leitura do cookie pro `Authorization: Bearer ${token}`.
- `app/api/auth/login/route.ts` e `app/api/auth/logout/route.ts`: inalterados, como previsto.
- Testes: novo `web/proxy.test.ts` (6 casos, usando `NextRequest` real em vez de mocks manuais); `app/api/auth/me/route.test.ts` e `app/api/barbearias/route.test.ts` tiveram o caso "401 sem cookie" removido (comportamento migrou pro Middleware, já coberto lá).

Nenhum desvio do plano identificado.

## Segurança e integridade

- `npm audit --omit=dev` (pasta `web/`): **0 vulnerabilidades**.
- Nenhuma dependência nova (Middleware é recurso nativo do Next.js, já em uso no projeto).
- Defesa em profundidade confirmada na Etapa 3: o backend (`api/src/auth/jwt-auth.guard.ts`) rejeita com 401 qualquer requisição sem token válido, independente do comportamento do Next.js — mesmo numa eventual falha do Middleware, nenhuma rota fica exposta de fato.
- Nenhuma rota de API ficou sem proteção: todos os 11 arquivos afetados agora dependem do Middleware pra essa checagem, e o `matcher` (`/api/:path*`) cobre todas elas, incluindo as dinâmicas (`[id]`, `[permissaoId]`).

## Testes e build

- `npx tsc --noEmit`: sem erros.
- `npm run lint`: sem problemas.
- `npx vitest run`: **71/71 testes passando (15 arquivos)**.
- `npm run build`: build de produção concluído com sucesso (18/18 páginas estáticas geradas, "Proxy (Middleware)" listado normalmente, sem erros de compilação).

## Conclusão

Etapa 5 concluída. Implementação fiel ao plano, sem desvios. A checagem de token duplicada em 16 handlers foi centralizada num único ponto (`proxy.ts`), reduzindo a superfície de manutenção sem abrir mão da defesa em profundidade do backend. Pronto para commit, mediante confirmação do dono.
