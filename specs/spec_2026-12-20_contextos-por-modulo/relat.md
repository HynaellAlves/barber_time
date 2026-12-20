# Relatório — Contextos de RLS por módulo

## Fidelidade ao plano

- `api/src/prisma/with-permissions.ts`: não sofreu nenhuma alteração, como definido.
- Três arquivos novos criados, cada um só repassando pra `withPermissions`, mesma assinatura `(prisma, permissions, fn)`:
  - `api/src/audit/with-audit-context.ts` (`withAuditContext`)
  - `api/src/barbershop/with-barbershop-context.ts` (`withBarbershopContext`)
  - `api/src/user/with-user-context.ts` (`withUserContext`)
- Serviços atualizados trocando só o import e o nome da chamada, sem nenhuma outra linha alterada:
  - `audit.service.ts` — `save` e `findAll` passam a usar `withAuditContext`.
  - `barbershop.service.ts` — `create`, `findAll`, `update`, `remove` passam a usar `withBarbershopContext`.
  - `user.service.ts` — `create` e `update` passam a usar `withUserContext`. `findAll`, `deactivate` e `reactivate` (que não usavam `withPermissions`) ficaram intocados.
- `api/src/appointment/with-appointment-context.ts`: `withAppointmentContext` agora chama `withPermissions` internamente, setando `app.user_id` dentro do callback; a regex `CHAVE_VALIDA` duplicada foi removida do arquivo. `withLookupCode` não foi alterado.

## Segurança e integridade

- Nenhuma dependência nova instalada.
- Nenhuma mudança de comportamento observável: o `SET LOCAL app.permissions` continua sendo montado com a mesma filtragem (`CHAVE_VALIDA` do arquivo genérico), e no caso de `appointment`, o `SET LOCAL app.user_id` continua sendo executado logo em seguida, dentro da mesma transação.
- Nenhuma policy de RLS, permissão de rota ou guard foi tocada.
- Confirmado por busca no código que nenhum outro arquivo importava `CHAVE_VALIDA` de `with-appointment-context.ts` antes da remoção.

## Testes e build

- `npx tsc --noEmit` limpo.
- `npm run lint` (oxlint --type-aware) sem apontamentos.
- `npm test` — 80/80 testes passando (77 anteriores + 3 novos: um por módulo novo, confirmando a delegação pra `withPermissions`). `with-appointment-context.spec.ts` passou sem nenhum ajuste, confirmando que o `SET LOCAL` final não mudou.
- `npm run build` concluído com sucesso.
- `npm audit --omit=dev` — 0 vulnerabilidades.

## Pendências / fora de escopo

- Nenhuma. Débito técnico da spec anterior (`spec_2026-12-20_tabela-agendamentos`) encerrado por completo, incluindo o ponto de inconsistência encontrado em `appointment` durante a Etapa 3 desta spec.
