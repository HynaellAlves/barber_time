# Spec: Filtro explícito na aplicação (defesa em profundidade) para escopos "own"

## Contexto

O vazamento corrigido em `service_select_public` (ver commit
`fix(api): corrige vazamento de Service para qualquer sessao autenticada`)
só existia porque a **única** linha de defesa contra "ver dados de outra
barbearia" era a policy de RLS. Quando uma policy "pública" paralela
acabou liberando geral por engano, nada na camada de aplicação detectou
ou bloqueou isso — o código simplesmente repassou o resultado que o
banco devolveu.

Hoje, todo `findAll`/listagem com split `*all`/`*own` (Service,
Appointment, WorkSchedule) segue o mesmo padrão: a query roda sem
nenhum `.where()` de escopo, contando 100% com a RLS pra restringir as
linhas quando o chamador só tem a permissão `*own`. Isso funciona
enquanto as policies estão corretas, mas não tem nenhuma camada extra
de proteção se uma policy tiver um bug (como o que acabou de acontecer)
— e também não distingue "não tem permissão nenhuma" de "só pode ver os
próprios", então nunca dá um 403 claro nesses casos, só devolve uma
lista vazia (ou filtrada) sem avisar.

## Decisão

Adicionar um filtro explícito na camada de aplicação em cada `findAll`
que hoje depende só de RLS pra escopo "own", **sem remover a RLS** (ela
continua como a segunda camada, inclusive protegendo contra um bug
futuro nesse filtro de aplicação). Quando o chamador não tem nem `*all`
nem `*own`, a aplicação lança `ForbiddenException` direto, em vez de
deixar a RLS devolver uma lista vazia silenciosamente.

## Escopo

### `ServiceService.findAll`

- Tem `services.readall`: sem filtro (vê tudo, como hoje).
- Tem só `services.readown`: filtra explicitamente por
  `barbershopId` dentre as barbearias vinculadas ao chamador
  (`BarbershopUser.where({ userId: callerId })`), com um `IN` no
  `where` do `Service`, espelhando o critério usado na própria RLS
  (`service_select_own`).
- Não tem nenhuma das duas: `ForbiddenException` (hoje nem chegaria
  aqui, porque `ServicePermissionGuard` já bloqueia antes — mas o
  método fica correto e auto-contido de qualquer forma, não dependente
  só do guard do controller).

### `AppointmentService.findAll`

- Tem `appointments.read`: sem filtro (vê tudo, como hoje).
- Tem só `schedule.read`: filtra explicitamente por
  `barberId: userId` (critério já usado por `appointment_select_own`).
- Não tem nenhuma das duas: `ForbiddenException`.

### `WorkScheduleService.findAll`

- Já recebe um `targetUserId` explícito (via query param
  `?userId=`, default pro próprio chamador) — mas hoje não valida nada
  antes de consultar; se o chamador só tem `schedules.readown` e manda
  um `targetUserId` de outro barbeiro, a RLS devolve lista vazia sem
  nenhum aviso.
- Novo comportamento: se não tem `schedules.readall` e
  `targetUserId !== callerUserId`, `ForbiddenException` direto, antes
  de consultar o banco.
- Com `schedules.readall`: sem restrição, como hoje.

### Fora de escopo

- `PublicBookingService` (`findBarbershops`/`findBarbers`/
  `findServices`): já tratado hoje — `findServices` acabou de ganhar o
  `withPublicBooking` nesta sessão, e os outros dois são
  intencionalmente 100% públicos (sem nenhum conceito de "own"), não
  há regressão de escopo a prevenir aqui.
- `WorkScheduleService.update`: já é `where({ userId: targetUserId,
  weekday })`, ou seja, já tem filtro explícito por `targetUserId` — só
  falta a mesma checagem de "não pode editar o de outro sem
  `schedules.editall`" ser explícita em vez de só confiar no `null` que
  a RLS devolve (ver abaixo, incluído no escopo por consistência).
- Qualquer tabela sem split `*all`/`*own` (User, Barbershop, Profile,
  Permission, AuditLog) — são todas admin-only, sem conceito de "dono",
  fora desse problema.

### `WorkScheduleService.update` (incluído por consistência com o `findAll`)

- Mesma checagem: se não tem `schedules.editall` e
  `targetUserId !== callerUserId`, `ForbiddenException` direto, antes
  do `updateFirst`.

## Testes

- `ServiceService.findAll`: novo caso cobrindo o filtro explícito por
  barbershop quando só tem `services.readown`, e o `ForbiddenException`
  sem nenhuma das duas permissões.
- `AppointmentService.findAll`: mesmo padrão, filtro por `barberId` e
  `ForbiddenException`.
- `WorkScheduleService.findAll`/`update`: novo caso de
  `ForbiddenException` ao pedir/editar o `targetUserId` de outro
  usuário sem `schedules.*all`.

## Fora de escopo

- Qualquer mudança de RLS/migração — essa spec é só sobre a camada de
  aplicação; a RLS continua exatamente como está, inclusive o fix já
  aplicado em `service_select_public`.
