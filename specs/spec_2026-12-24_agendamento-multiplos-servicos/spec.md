# Spec: Base de dados para agendamento com múltiplos serviços e intervalo de slot por barbeiro

## Objetivo

Preparar o modelo de dados para suportar, no futuro cálculo de horários
disponíveis (tela pública de marcação, ainda não desenhada), duas coisas
discutidas e decididas nesta conversa:

1. Um agendamento (`Appointment`) poder conter **múltiplos serviços**
   (ex.: barba + cabelo numa mesma reserva), cuja duração total é a soma
   das durações de cada serviço escolhido.
2. Cada **barbeiro** ter seu próprio **intervalo de slot** (granularidade,
   em minutos, usada para gerar os horários candidatos de início) — e não
   um valor único por barbearia, já que cada barbeiro tem seu próprio ritmo
   de atendimento.

## Necessidade

Hoje `Appointment` não tem nenhuma relação com `Service` — guarda só
`clientName`/`clientPhone`/`clientEmail` e `startAt`/`endAt`, calculados e
enviados pelo próprio chamador de `POST /appointments`. Não há como saber
quais serviços foram prestados num agendamento, nem como calcular
automaticamente a duração total de uma reserva com mais de um serviço.

Também não existe, hoje, nenhum campo que defina a granularidade do grid de
horários por barbeiro — decisão necessária para o algoritmo de geração de
horários disponíveis que será implementado na tela pública de marcação
(spec futura, ainda não desenhada).

Esta spec cobre só a base (schema + edição administrativa do novo campo);
o algoritmo de cálculo de disponibilidade e a tela de marcação em si ficam
para a próxima spec, que vai consumir o que for entregue aqui.

## Decisões já confirmadas na conversa

- **Tabela de junção** `Appointment` ↔ `Service` (N:N) — um agendamento
  pode ter vários serviços, e um serviço pode aparecer em vários
  agendamentos. Cada linha da junção guarda o **preço praticado no
  momento da reserva** (snapshot de `Service.price`), não uma referência
  que mudaria se o preço do serviço for alterado depois.
- **Coluna nova `slotIntervalMinutes`** (padrão `30`), guardando em
  **minutos** o intervalo do grid de horários daquele barbeiro.
  Decidido que ela fica em **`BarbershopUser`** (o vínculo barbeiro↔
  barbearia), não em `User` — porque:
  - Só existe uma linha de `BarbershopUser` para quem é `BARBER` (um
    `ADMIN` nunca tem vínculo), então o campo já fica naturalmente restrito
    a quem faz sentido, sem precisar de validação condicional por `role`.
  - É consistente com `WorkSchedule`, que já trata configurações desse
    tipo como escopadas por barbearia (carrega `barbershopId`, não só
    `userId`).
  - Se um barbeiro um dia atender em mais de uma barbearia (o schema já
    permite via N:N), o intervalo pode variar por barbearia, não precisa
    ser um valor fixo do barbeiro em qualquer lugar que ele atenda.
- Apesar de o campo morar em `BarbershopUser`, a edição continua sendo via
  **`PATCH /users/:id`** (sem endpoint novo), reaproveitando a **mesma
  permissão já existente** (`users.edit`, verificada hoje por
  `UserPermissionGuard`). O `UserService.update()` já gerencia a linha de
  `BarbershopUser` do usuário internamente (cria/atualiza via `upsert` ao
  processar `barbershopId`) — o novo campo é incluído nesse mesmo fluxo.

## Pontos afetados

- `api/prisma/schema.prisma`: novo modelo de junção `AppointmentService`
  (com campo de preço praticado); novo campo `slotIntervalMinutes` em
  `BarbershopUser`.
- `api/src/user/user.service.ts` / `user.controller.ts`: aceitar o novo
  campo no corpo do `PATCH /users/:id`.
- `api/src/appointment/appointment.service.ts` /
  `appointment.controller.ts`: `POST /appointments` passa a aceitar uma
  lista de `serviceIds` e persistir a relação na tabela de junção (mínimo
  necessário para a tabela não ficar sem uso — sem isso não há como
  verificar que a relação funciona de ponta a ponta).
- Migração Prisma nova.

## Fora de escopo

- O algoritmo de cálculo de horários disponíveis em si (geração de slots
  pelo intervalo do barbeiro, checagem de colisão pela duração somada dos
  serviços escolhidos) — fica para a spec da tela pública de marcação.
- Qualquer tela nova (admin ou pública) para exibir ou configurar esse
  intervalo — nesta spec a edição é só via API (`PATCH /users/:id`), sem UI
  dedicada. Se quiser um campo visível na tela de edição de usuário do
  admin, isso pode ser decidido agora ou deixado para depois.
- Validação de que a duração somada dos serviços bate com
  `endAt - startAt` em `POST /appointments` — por ora o endpoint aceita
  `startAt`/`endAt` calculados pelo chamador, como já funciona hoje; a
  validação de duração fica para quando o cálculo de disponibilidade
  existir.

## Decisões confirmadas (continuação)

- **Caso "sem vínculo":** verificado no código (`user.service.ts`) que
  `create()` já exige `barbershopId` para `role === 'BARBER'`, e
  `update()` já exige `barbershopId` ou vínculo já existente quando
  `roleFinal === 'BARBER'` — ou seja, todo `BARBER` que chega à etapa de
  persistência já tem, por construção, uma linha de `BarbershopUser`. O
  único caso real de "sem onde guardar" é alguém enviar
  `slotIntervalMinutes` para um usuário cujo `roleFinal` não é `BARBER`
  (ex.: `ADMIN`, que nunca tem `BarbershopUser`). Esse caso lança
  `BadRequestException`, espelhando a validação já existente para
  `barbershopId` + role errada ("Apenas usuários BARBER podem ser
  vinculados a uma barbershop.").
- **`POST /users` (criação):** aceita `slotIntervalMinutes` opcionalmente,
  por simetria com o `PATCH` (usa o padrão do banco, `30`, se omitido).
  Registrado como débito técnico em `DEBITOS.md` para revisão posterior
  (a decidir se merece validação/tratamento adicional além da aceitação
  simples implementada aqui).
