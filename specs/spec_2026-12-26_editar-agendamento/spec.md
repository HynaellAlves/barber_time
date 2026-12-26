# Editar agendamento (reagendar + dados do cliente)

## Ideia central

Hoje um agendamento (`Appointment`) só pode ser criado, listado ou excluído
permanentemente — não existe nenhuma forma de editá-lo depois de criado.
Vamos implementar a edição, cobrindo reagendamento (data/hora) e correção
dos dados que o próprio cliente informou no momento do agendamento
(nome, telefone, e-mail).

Durante o detalhamento técnico, identificamos que `create()` (criação de
agendamento) não valida sobreposição de horário entre agendamentos do
mesmo barbeiro, nem que a duração bate com a soma dos serviços escolhidos
— e que construir a edição em cima dessa base sem corrigir isso primeiro
abriria uma lacuna nova (hoje não dá pra setar `startAt`/`endAt` de jeito
nenhum; com a edição, passaria a dar, sem nenhuma validação real por trás).
Por isso esta spec foi dividida em duas frentes sequenciais.

## Objetivo

Permitir que staff autenticado corrija um agendamento já existente sem
precisar excluí-lo e recriá-lo do zero — com uma base de validação de
horário sólida por baixo, compartilhada entre criação e edição.

## Necessidade

Levantado na varredura de rotas de edição/deleção por tela: agendamento é
a única tela com delete mas sem edit. Hoje, qualquer erro de digitação nos
dados do cliente, ou necessidade de mudar o horário combinado, só pode ser
resolvido apagando o agendamento e cadastrando um novo — perdendo o
histórico e o `lookupCode` original usado pelo cliente para consultar o
agendamento.

## Frente 1 — Ajustar `create()` (pré-requisito)

Corrigir, na criação de agendamento, duas validações hoje ausentes:

- **Sobreposição de horário:** impedir criar um agendamento cujo
  `startAt`/`endAt` colida com outro agendamento já existente do mesmo
  `barberId`.
- **Duração consistente:** impedir que `startAt`/`endAt` enviados não
  batam com a soma de `durationMinutes` dos serviços escolhidos — hoje o
  endpoint aceita qualquer intervalo informado pelo cliente, sem checar
  contra os serviços.

A lógica de validação criada aqui (cálculo de sobreposição, cálculo de
duração a partir dos serviços) deve ficar isolada de forma reaproveitável
(ex.: um método/helper do `AppointmentService`), já que a Frente 2 vai
precisar da mesma checagem de sobreposição ao reagendar.

## Frente 2 — Editar agendamento

Depois da Frente 1 aplicada, implementar a edição propriamente dita:
reagendar (`startAt`, recalculando `endAt` a partir da duração original do
agendamento — o backend recalcula sozinho, não confia no `endAt` enviado
pelo cliente) e corrigir dados do cliente (`clientName`, `clientPhone`,
`clientEmail`). Reaproveita a checagem de sobreposição da Frente 1 pra
rejeitar um reagendamento que colida com outro agendamento do mesmo
barbeiro.

## Escopo confirmado com o dono do projeto

- **Campos editáveis:** data/hora (`startAt`/`endAt`) e dados do cliente
  (`clientName`, `clientPhone`, `clientEmail`).
- **Fora do escopo desta spec:** trocar o barbeiro (`barberId`) ou os
  serviços vinculados (`AppointmentService`) do agendamento — isso
  continua exigindo cancelar e recriar, por ora.
- **Quem pode editar:** por enquanto, somente staff autenticado — o
  barbeiro dono do agendamento e o admin (mesma régua de quem hoje pode
  excluir). Edição pelo próprio cliente final (sem login, via
  `lookupCode`) fica para uma spec futura.

## Pontos afetados

- **Backend (Frente 1):**
  - `api/src/appointment/appointment.service.ts` — ajuste em `create()`
    (validação de sobreposição + duração), extraindo a checagem de
    sobreposição pra um método reaproveitável pela Frente 2.
- **Backend (Frente 2):**
  - `api/src/appointment/appointment.controller.ts` — nova rota `PATCH
    /appointments/:id`.
  - `api/src/appointment/appointment.service.ts` — novo método de
    atualização, reaproveitando a checagem de sobreposição da Frente 1.
  - `api/src/appointment/appointment-permission.guard.ts` — nova regra
    para `PATCH`.
  - `api/prisma/contract.prisma` — novas policies de RLS de `UPDATE` em
    `Appointment` (`appointment_update_all` / `appointment_update_own`,
    espelhando o padrão já existente de `appointment_delete_all` /
    `appointment_delete_own`).
  - `api/src/seed.ts` — novas permissões de catálogo
    (`appointments.editall` / `appointments.editown`), atribuídas a
    ADMIN (all) e BARBER (own), mesma régua de `deleteall`/`deleteown`.
  - `api/prisma/manual-functions.sql` / migração — mapear
    `Appointment:UPDATE` em `app_permissions_for_audit`, pra auditoria
    de edição funcionar (mesmo padrão do `DELETE` já existente).
  - Auditoria: registrar a edição via `AuditService`, como já acontece
    na exclusão.
- **Frontend:**
  - `web/app/(shell)/barber/ScheduleView.tsx` (ou um
    `AppointmentDetailModal.tsx` novo, seguindo o padrão já estabelecido
    de modal próprio por tela) — UI para editar data/hora e dados do
    cliente de um agendamento existente.

## Fora de escopo

- Trocar barbeiro ou serviços do agendamento.
- Edição pelo cliente final sem login.
- Notificação ao cliente sobre a mudança (fica para o débito já
  registrado sobre confirmação de agendamento).
