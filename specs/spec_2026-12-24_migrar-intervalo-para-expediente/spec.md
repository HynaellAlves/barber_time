# Spec: Migrar intervalo de slot do barbeiro para o expediente por dia

Data: 2026-12-24

## Ideia central

O intervalo de minutos usado para gerar horários disponíveis (`slotIntervalMinutes`) hoje mora em `BarbershopUser`, um valor único por vínculo barbeiro+barbearia. Esta spec move esse campo para `WorkSchedule` (uma linha por dia da semana), permitindo que cada dia tenha seu próprio intervalo, e cria a tela de edição desse campo (hoje inexistente).

## Objetivo

- Permitir configurar o intervalo de slot por dia da semana, não só um valor único pra toda a semana.
- Dar ao projeto uma UI para editar esse campo, que hoje só existe no banco, sem nenhuma tela.
- Simplificar o cálculo de disponibilidade, eliminando uma consulta hoje necessária só para buscar esse valor.

## Necessidade

O campo foi criado em spec anterior (`spec_2026-12-24_agendamento-multiplos-servicos`) sem UI de edição. Ao avaliar onde colocar essa UI, ficou claro que a tabela atual (`BarbershopUser`) não é o lugar mais natural — `WorkSchedule` já representa "o dia de trabalho do barbeiro", e é onde esse valor conceitualmente pertence.

## Pontos afetados

### Backend (`api/`)

- `prisma/schema.prisma`: `slotIntervalMinutes Int @default(30)` sai de `BarbershopUser` e entra em `WorkSchedule`.
- Migration: adiciona a coluna em `WorkSchedule` (com o `@default(30)`, sem copiar valores existentes de `BarbershopUser`) e remove a coluna de `BarbershopUser`.
- `public-booking.service.ts`: `findAvailability` deixa de consultar `BarbershopUser` — usa `workSchedule.slotIntervalMinutes` direto. A validação "barbeiro vinculado a essa barbearia" passa a ser feita comparando `workSchedule.barbershopId` com o parâmetro recebido.
- `user.service.ts`: remove toda a lógica de `slotIntervalMinutes` de `create`/`update` (o campo deixa de ser aceito em `POST /users` e `PATCH /users/:id`).
- `work-schedule.service.ts`/`work-schedule.controller.ts`: `PATCH /work-schedules/:userId/:weekday` passa a aceitar `slotIntervalMinutes` no corpo, usando as permissões já existentes (`schedules.editall`/`schedules.editown`).

### Frontend (`web/`)

- `web/app/(shell)/work-schedule/WorkScheduleView.tsx`: cada linha de dia (`WorkScheduleRow`) ganha um input de minutos, salvo junto com `closed`/`startTime`/`endTime` no mesmo botão "Salvar".
- Nenhuma mudança em `web/app/(shell)/admin/users/` (o campo nunca chegou a ter UI lá).

### Documentação

- Remove o débito técnico "`POST /users` aceita `slotIntervalMinutes` sem revisão aprofundada" do `DEBITOS.md` — deixa de existir, já que o campo sai de `User`/`BarbershopUser` por completo.

## Fora de escopo

- Backfill de valores já existentes em `BarbershopUser.slotIntervalMinutes` (descartado, a pedido explícito do dono do projeto).
- Qualquer mudança em `AppointmentService` ou no fluxo de criação de agendamento (`POST /appointments`).
- Mudanças na tela `/agendar` ou `/consulta`.
