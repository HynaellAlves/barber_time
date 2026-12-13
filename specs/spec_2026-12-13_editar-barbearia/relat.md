# Relatório de validação — Editar barbearia

Data: 2026-12-13

## Observação de processo

Esta demanda foi executada sem passar formalmente pelas Etapas 1–5 do `FLUXOS.md` no momento da implementação — apenas uma confirmação rápida de escopo foi feita em chat antes de codar. O dono do projeto notou o desvio ("Esqueceu do fluxo?") e a spec/plano/relatório foram escritos retroativamente, documentando o que já havia sido levantado, implementado e testado.

## O que foi feito

- Nova permissão `barbearias.editar` no catálogo (seed).
- `BarbeariaPermissaoGuard` passa a mapear `PATCH` → `editar`.
- Nova rota `PATCH /barbearias/:id` (API) e proxy equivalente (frontend).
- Botão/modal de edição na listagem de barbearias, condicionado à permissão.

## Build e testes

- API: `npm run build` — sucesso. `npm test` — 1 arquivo, 1 teste, passou.
- Frontend: `npm run build` — sucesso, com `/api/barbearias/[id]` listada.
- Seed re-executado: admin recebeu a nova permissão `barbearias.editar`.

## Auditoria de dependências

- `npm audit --omit=dev` na API e no frontend: 0 vulnerabilidades.

## Pontos de segurança/quebras observados

Nenhum. Rota nova segue o mesmo padrão de guard já em uso; nenhuma mudança de schema.
