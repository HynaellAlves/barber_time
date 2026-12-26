# Plano técnico — Silenciar aviso "instant"

## Abordagem

Em vez de adicionar `export const instant = false;` em cada um dos 6 `page.tsx` listados no débito, adicionar uma única vez no layout compartilhado `app/(shell)/layout.tsx`, que envolve (via `AuthGate`) exatamente essas rotas. Conforme a doc oficial do Next 16 (`route-segment-config/instant.md`): "Setting `false` on a layout... Place the `false` as low as possible — only as high as needed to cover the routes you want to opt out", e nesse caso o layout `(shell)` é exatamente o ponto mais baixo que cobre todas as rotas afetadas de uma vez, sem afetar rotas fora do grupo (`login`, `consulta`, `agendar`).

`instant = false` não desativa a validação pra todas as páginas filhas automaticamente segundo a doc ("Setting `instant = false` on a layout does not disable navigation validation for all child pages... Navigations between pages beneath that shared layout are still validated"), mas desativa a validação de static-shell da árvore inteira abaixo dele (ponto já suficiente pra silenciar o aviso reportado), e como nenhuma dessas páginas opta explicitamente por `instant = true`, não há validação remanescente a disparar o aviso.

## Arquivos alterados

- `web/app/(shell)/layout.tsx`: adiciona `export const instant = false;`.
- `DEBITOS.md`: remove o item "Web — nenhuma página é 'instant'" ao final da Etapa 5.

## Validação planejada (Etapa 5)

- `npx tsc --noEmit` e `npx vitest run` em `web/`.
