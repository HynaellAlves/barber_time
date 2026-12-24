# Plan: Migrar intervalo de slot do barbeiro para o expediente por dia

Data: 2026-12-24

## Backend (`api/`)

### Schema e migration

- `prisma/schema.prisma`: remove `slotIntervalMinutes Int @default(30)` de `BarbershopUser`; adiciona o mesmo campo em `WorkSchedule`.
- `seed-work-schedules.ts`: `createMany` passa a incluir `slotIntervalMinutes: 30` (o default já cobre isso automaticamente via schema, mas o valor explícito deixa claro o seed de novas linhas).
- Migration gerada via `npx prisma migrate dev --create-only` (sem edição manual de RLS, já que não mexe em política nenhuma — `WorkSchedule` e `BarbershopUser` mantêm as políticas que já têm). Sem backfill: a coluna nova nasce com o `@default(30)` pra todas as linhas existentes, e a coluna antiga é simplesmente dropada.

### `api/src/user/user.service.ts`

- `CreateUserInput`/`UpdateUserInput`: remove `slotIntervalMinutes?: number`.
- `create()`: remove a validação de `slotIntervalMinutes !== undefined && role !== 'BARBER'` e o spread condicional no `barbershopUser.create`.
- `update()`: remove as duas validações relacionadas a `slotIntervalMinutes` (role e múltiplos vínculos) e toda a lógica condicional no `barbershopUser.upsert`/`update` (o bloco inteiro do `else if` que atualiza `slotIntervalMinutes` sem `barbershopId` é removido).

### `api/src/work-schedule/work-schedule.service.ts` e `work-schedule.controller.ts`

- `UpdateWorkScheduleInput`/`UpdateWorkScheduleBody`: ganham `slotIntervalMinutes?: number`.
- `update()`: o `tx.workSchedule.update(...)` passa a incluir `...(data.slotIntervalMinutes !== undefined ? { slotIntervalMinutes: data.slotIntervalMinutes } : {})`, mesmo padrão dos campos já existentes (`startTime`/`endTime`/`closed`). Nenhuma mudança de permissão — já usa `schedules.editall`/`schedules.editown` via `withWorkScheduleContext`.
- `findAll()`: sem mudança — `slotIntervalMinutes` já vem junto por ser um campo normal de `WorkSchedule` (sem `select` explícito, o Prisma traz todas as colunas).

### `api/src/public-booking/public-booking.service.ts`

- `findAvailability()`:
  - Remove a consulta a `this.prisma.barbershopUser.findUnique(...)`.
  - A validação "barbeiro vinculado a essa barbearia" passa a ser: depois de buscar `workSchedule`, checar `workSchedule.barbershopId !== barbershopId` → `throw new BadRequestException('Barbeiro não vinculado a essa barbearia.')` (mesma mensagem de erro, só a fonte do dado muda).
  - `slotIntervalMinutes` passa a vir de `workSchedule.slotIntervalMinutes` em vez de `barbershopUser.slotIntervalMinutes`.
  - Ordem das checagens: busca `workSchedule` → se não existir, `[]` (comportamento já existente) → se existir mas `barbershopId` não bate, `BadRequestException` → se `closed`, `[]` → senão segue o cálculo normal.

## Frontend (`web/`)

### `web/app/(shell)/work-schedule/WorkScheduleView.tsx`

- Tipo `WorkSchedule` ganha `slotIntervalMinutes: number`.
- `WorkScheduleRow`: novo `useState<number>(schedule.slotIntervalMinutes)` pro valor do input; novo `<input type="number" min={5} step={5} ...>` (rótulo "Intervalo (min)"), ao lado dos campos de horário existentes, desabilitado quando `closed` (mesma UX dos campos de hora).
- `save()`: o `body` do `PATCH` passa a incluir `slotIntervalMinutes` junto com `closed`/`startTime`/`endTime`.

## Documentação

- `DEBITOS.md`: remove a seção "`POST /users` aceita `slotIntervalMinutes` sem revisão aprofundada" — deixa de existir, já que o campo sai de `User`/`BarbershopUser` por completo.

## Testes

- `api/src/user/user.service.spec.ts`: remove os testes e mocks relacionados a `slotIntervalMinutes` em `create`/`update`.
- `api/src/work-schedule/work-schedule.service.spec.ts`: novo teste cobrindo `update()` com `slotIntervalMinutes` no body.
- `api/src/public-booking/public-booking.service.spec.ts`: remove o mock de `barbershopUserFindUnique`; ajusta o mock de `workScheduleFindUnique` para já incluir `slotIntervalMinutes`; novo teste cobrindo a rejeição quando `workSchedule.barbershopId` não bate com o barbershopId pedido (substituindo o teste atual "rejeita quando o barbeiro não está vinculado à barbearia").
- `web/app/(shell)/work-schedule/WorkScheduleView.test.tsx` (se existir; senão, criar): cobre o novo input de intervalo e seu envio no `PATCH`.

## Fora de escopo (reafirmado da spec)

- Backfill de dados existentes.
- Mudanças em `AppointmentService`, `POST /appointments`, `/agendar` ou `/consulta`.
