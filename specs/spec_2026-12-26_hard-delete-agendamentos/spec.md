# Spec: Hard delete de agendamentos

## Contexto

Diferente do caso de `Service`, `Appointment` **não tem nenhuma FK
`Restrict`** bloqueando a exclusão: a única FK de entrada é
`AppointmentService.appointmentId → Appointment`, já `onDelete:
Cascade`. Confirmado também que o dono já apagou manualmente
agendamentos antigos direto no banco (`DELETE FROM "Appointment"`) sem
nenhum erro. Ou seja, o escopo aqui é bem mais simples que o de
`Service`: não precisa de mudança de contrato/migração nenhuma, só
endpoint + permissão + UI.

## Decisões confirmadas com o dono

- **Quem pode excluir**: `ADMIN` (qualquer agendamento) e `BARBER`
  (só os próprios) — mesmo padrão de visibilidade já existente hoje
  (`appointments.read` pra ver todos, `schedule.read` pra ver só os
  próprios via RLS). Novas permissões: `appointments.deleteall` /
  `appointments.deleteown` (mesmo padrão de nomenclatura usado em
  `services.deleteall`/`deleteown`, não o padrão
  `appointments.read`/`schedule.read` que já existia pra leitura).
- **Onde na UI**: tanto na visualização em tabela (lista cronológica)
  quanto no modal do dia — os dois lugares que já renderizam um card
  por agendamento em `ScheduleView.tsx`, consistente com o toggle
  calendário/tabela já existente.
- **Sem pré-condição**: nenhuma checagem extra antes de excluir (não
  existe soft-delete/cancelamento de agendamento hoje, então não há
  "estado" prévio a considerar).

## Escopo

### Banco / contrato

Nenhuma mudança de schema. Nova policy `policy_delete` em
`Appointment`, espelhando o padrão de `service_delete_all`/`own`:

- `appointment_delete_all`: `app_has_permission('appointments.deleteall')`.
- `appointment_delete_own`: `app_has_permission('appointments.deleteown')
  AND "barberId" = current_setting('app.user_id', true)` — mesmo
  critério já usado em `appointment_select_own`.

### Backend (`api/`)

- `src/appointment/appointment.service.ts`: novo método `hardDelete(id,
  permissions, userId)`, usando o mesmo helper de contexto já existente
  (`withAppointmentContext`), chamando `.deleteFirst()`, lançando
  `NotFoundException` se não encontrar (mesmo padrão de
  `service.service.ts`).
- `src/appointment/appointment.controller.ts`: novo `@Delete(':id')`,
  guardado por `JwtAuthGuard` + `AppointmentPermissionGuard` (hoje só
  aplicado no `GET`), chamando `hardDelete()` e registrando auditoria
  via `auditService.recordAppointment(userId, 'DELETE', result,
  permissions)` — **novo método** em `audit.service.ts` (não existe
  `recordAppointment` hoje, já que a criação de agendamento nunca foi
  auditada — ver débito já registrado em `DEBITOS.md` sobre isso;
  fora de escopo auditar a criação, só a exclusão nova entra aqui).
- `src/appointment/appointment-permission.guard.ts`: hoje só sabe
  checar permissão de leitura (`schedule.read`/`appointments.read`),
  de forma fixa, sem olhar o método HTTP. Precisa generalizar pra
  mapear `DELETE` → `appointments.deleteall`/`deleteown`, mantendo o
  `GET` como está.
- `src/seed.ts`: novas entradas no catálogo
  (`appointments.deleteall`, `appointments.deleteown`); `BARBER` ganha
  `appointments.deleteown` (adicionado a `barberOwnKeys`); `ADMIN`
  ganha automaticamente (como qualquer permissão nova, via o loop
  existente).
- **Função manual `app_permissions_for_audit`** (vive só no banco, fora
  do contrato do Prisma — documentada em `api/prisma/manual-functions.sql`):
  precisa de um novo caso `'Appointment:DELETE' THEN
  ARRAY['appointments.deleteall', 'appointments.deleteown']`, senão o
  INSERT de auditoria falha silenciosamente — mesmo bug que acabou de
  ser corrigido pra `Service:DELETE` nesta sessão. Diferente daquele
  fix (aplicado direto no banco, por não haver mudança de contrato
  simultânea pra pegar carona), **esta migração já muda o contrato**
  (nova policy em `Appointment`), então os dois `CREATE OR REPLACE
  FUNCTION` (`app_has_permission` sem mudança de conteúdo, só pra ficar
  rastreado, e `app_permissions_for_audit` com o novo caso) entram como
  passos `rawSql` dentro do `migration.ts` desta mesma migração —
  passando a fazer parte do histórico rastreado de migrações a partir
  de agora, em vez de só documentação solta. Atualizar
  `api/prisma/manual-functions.sql` junto, pra continuar refletindo o
  estado real.

### Frontend (`web/`)

- `app/api/appointments/[id]/route.ts` (novo): export `DELETE`,
  encaminha pro backend `DELETE /appointments/:id` (mesmo padrão de
  `app/api/services/[id]/route.ts`).
- `app/(shell)/barber/ScheduleView.tsx`:
  - Novo botão de excluir (ícone de lixeira) em cada card de
    agendamento, tanto na view de tabela (`sortedAppointments.map`)
    quanto no modal do dia (`selectedDayAppointments.map`) — os dois
    `.map()` já existentes, mesmo JSX de card.
  - Visível só pra quem tem `appointments.deleteall` ou
    `appointments.deleteown` (via `useMe()`, mesmo padrão de
    `canManage`/`canDelete` em `ServiceActionButtons`).
  - `ConfirmModal` antes de excluir (mesma UX do hard delete de
    serviços), deixando claro que é irreversível.
  - Após excluir: remove o agendamento do estado local (sem precisar
    recarregar a lista inteira) e fecha o modal do dia se a exclusão
    foi feita de lá e não sobrar mais nenhum agendamento naquele dia
    (comportamento a confirmar no plano técnico, com o diff exato).

### Testes

- `api/src/appointment/appointment.service.spec.ts`: cobre
  `hardDelete` (sucesso e `NotFoundException`).
- `api/src/appointment/appointment-permission.guard.spec.ts`: cobre o
  novo mapeamento de `DELETE` (permitido com
  `appointments.deleteall`/`deleteown`, negado sem; `GET` continua
  funcionando como hoje).
- `api/src/audit/audit.service.spec.ts`: cobre o novo
  `recordAppointment`, se o arquivo testar cada `recordX` individualmente
  (confirmar padrão no plano técnico).
- `web/app/(shell)/barber/ScheduleView.test.tsx`: novos casos cobrindo
  o botão de excluir aparecendo/não aparecendo conforme permissão, e o
  fluxo de confirmar exclusão.

## Fora de escopo

- Soft delete/cancelamento de agendamento — não existe hoje, não entra
  aqui.
- Auditar a **criação** de agendamento (débito já registrado,
  separado).
- Qualquer mudança em `public-booking.service.ts` (cálculo de horários
  livres) — já se comporta corretamente sem mudança (agendamento
  excluído libera o horário automaticamente, por não existir mais na
  tabela).
