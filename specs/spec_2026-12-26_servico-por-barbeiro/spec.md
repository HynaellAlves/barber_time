# Spec: Serviço vinculado ao barbeiro (não mais à barbearia)

## Contexto

Hoje `Service.barbershopId` vincula o serviço (nome, duração, preço) à
barbearia inteira — todos os barbeiros de uma mesma barbearia
compartilham a mesma lista e o mesmo preço. Decisão confirmada com o
dono: **cada barbeiro passa a ter sua própria lista de serviços,
inclusive preço**, mesmo que dividam a mesma barbearia. A coluna troca
de `barbershopId` pra `barberId` (FK pra `User`).

## Decisões confirmadas com o dono

- **Modelo**: `Service.barberId` no lugar de `Service.barbershopId`.
  Serviço deixa de ser um catálogo compartilhado da barbearia.
- **Dados já existentes**: cada serviço hoje vinculado a uma barbearia
  com N barbeiros linkados (`BarbershopUser`) vira N linhas — uma cópia
  por barbeiro, com os mesmos dados (nome/duração/preço), cada cópia
  independente dali em diante.

## Escopo

### Contrato / banco

- `contract.prisma`: `Service.barbershopId` → `Service.barberId`,
  FK pra `User` (`onDelete: Restrict`, mesmo critério já usado em
  `Appointment.barberId → User` — não dá pra apagar um barbeiro com
  serviços cadastrados).
- RLS: as policies `service_*_own` hoje fazem um `EXISTS` contra
  `BarbershopUser` pra achar as barbearias do chamador; com `barberId`
  direto na tabela, simplificam pra comparação direta
  (`"barberId" = current_setting('app.user_id', true)`), igual ao
  padrão já usado em `appointment_select_own`/`appointment_delete_own`.
  `service_select_public`/`service_*_all` não mudam de forma (não
  dependem da coluna trocada).
- **Migração em duas etapas**, pelas razões já documentadas nesta
  sessão sobre o que o sistema de migração do Prisma 8 aceita (só DDL
  que já bate com o contrato final; nada de copiar/duplicar linha por
  cima disso numa migração só):
  1. **Migração A**: adiciona `barberId` (nullable por enquanto), FK
     pra `User`; mantém `barbershopId` e a RLS antiga intactas.
  2. **Script avulso, fora do sistema de migração** (mesma categoria
     de `seed.ts` — não entra como migração rastreada, documentado e
     rodado uma única vez): para cada `Service` existente, busca os
     `BarbershopUser` da sua `barbershopId`; atualiza a própria linha
     com o `barberId` do primeiro vínculo, e insere uma cópia pra cada
     vínculo adicional. Roda contra produção com autorização explícita,
     igual a toda escrita em banco nesta sessão.
  3. **Migração B**: `barberId` vira `NOT NULL`, `barbershopId` é
     removida (coluna + FK + índice), e as policies `service_*_own`
     passam a usar o critério direto por `barberId`.

### Backend (`api/`)

- `service.service.ts`:
  - `create`: recebe `barberId` em vez de `barbershopId`.
  - `findAll`: o filtro "own" (adicionado nesta sessão, debate em
    `spec_2026-12-26_filtro-defesa-em-profundidade`) simplifica — não
    precisa mais consultar `BarbershopUser`, filtra direto por
    `barberId: userId`.
- `appointment.service.ts`: a validação de `serviceIds` no `create()`
  (hoje `.where({ barbershopId: data.barbershopId, deactivatedAt: null
  })`) passa a filtrar por `.where({ barberId: data.barberId,
  deactivatedAt: null })` — os serviços válidos pra um agendamento
  passam a ser só os do barbeiro escolhido, não mais os de toda a
  barbearia.
- `public-booking.service.ts`/`public-booking.controller.ts`:
  `findServices(barbershopId)` vira `findServices(barberId)`, endpoint
  `GET /public-booking/barbershops/:id/services` vira
  `GET /public-booking/barbers/:barberId/services`.
- `seed.ts`: atualiza a descrição das permissões `services.readown`/
  `createown`/`editown`/`deleteown` (texto hoje fala "das próprias
  barbearias", passa a "os próprios serviços").

### Frontend (`web/`)

- `app/agendar/AgendarForm.tsx`: a busca de serviços (hoje feita junto
  com a de barbeiros, na transição barbearia→barbeiro) passa pra
  transição barbeiro→serviços, usando a nova rota
  `/api/public-booking/barbers/:barberId/services`. O fluxo de etapas
  (barbearia → barbeiro → serviços → data/hora → dados → confirmação)
  não muda de ordem, só o momento em que a lista de serviços é buscada.
- `app/api/public-booking/barbershops/[id]/services/route.ts` vira
  `app/api/public-booking/barbers/[barberId]/services/route.ts`.
- `app/(shell)/services/page.tsx`: troca a busca de `barbershops` (pra
  resolver nome na tabela e popular o seletor do admin) por uma busca
  de barbeiros — reaproveitando `GET /users` (já existe, admin-only via
  `users.read`) filtrado por `role === 'BARBER'` no servidor.
- `app/(shell)/services/ServicesTable.tsx`: coluna "Barbearia" vira
  "Barbeiro"; resolve o nome via a lista de barbeiros recebida (ou via
  `me` quando o próprio chamador é o barbeiro e não tem `users.read`
  pra ver a lista completa — mesmo princípio de fallback que existia
  pra barbershops).
- `app/(shell)/services/NewServiceModal.tsx`: o seletor de "Barbearia"
  vira seletor de "Barbeiro" (só aparece se houver mais de uma opção,
  igual hoje); quem só tem `services.createown` não vê seletor nenhum
  — `barberId` é sempre o próprio (`me.userId`), sem precisar de
  array/ambiguidade (diferente do caso de barbershops, onde um barbeiro
  podia estar em mais de uma barbearia — aqui não há essa ambiguidade,
  o barbeiro só pode ser ele mesmo).

### Testes

- Backend: `service.service.spec.ts` (create com `barberId`, `findAll`
  simplificado sem `BarbershopUser`), `appointment.service.spec.ts`
  (validação de serviços por `barberId`), `public-booking.service.spec.ts`
  (`findServices` por `barberId`).
- Frontend: `NewServiceModal.test.tsx`/`ServicesTable.test.tsx` (se
  existirem — confirmar no plano), `AgendarForm.test.tsx` (busca de
  serviços na etapa certa, com a URL nova).

## Fora de escopo

- Qualquer mudança em `AppointmentService` (o snapshot do agendamento já
  salva nome/duração/preço direto, sem depender da FK de `Service` —
  nada muda aqui).
- Reaproveitar serviço entre barbeiros da mesma barbearia (cada cópia é
  independente a partir da migração; não há "serviço compartilhado com
  override" — isso foi an opção descartada em favor da troca direta de
  coluna).
- Qualquer UI de "transferir" ou "copiar" serviços entre barbeiros —
  não foi pedido, cada um cria os seus a partir de agora.
