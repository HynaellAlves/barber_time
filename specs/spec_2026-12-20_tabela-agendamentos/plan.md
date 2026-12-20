# Plano técnico: Tabela de agendamentos

## Frente 1 — Model

### Model Prisma

```prisma
model Appointment {
  id           String   @id @default(cuid())
  barbershopId String
  barberId     String
  startAt      DateTime
  endAt        DateTime
  clientName   String
  clientPhone  String
  clientEmail  String
  lookupCode   String   @unique
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  barbershop Barbershop @relation(fields: [barbershopId], references: [id], onDelete: Cascade)
  barber     User       @relation(fields: [barberId], references: [id])
}
```

- `barbershopId`/`barberId` são guardados diretamente na tabela (não só via `BarbershopUser`), porque o agendamento precisa manter o vínculo fixo mesmo que o barbeiro troque de barbershop depois.
- `User` ganha a relação inversa `appointments Appointment[]`; `Barbershop` ganha `appointments Appointment[]`.
- Sem campo de serviço e sem campo de status, conforme a spec.

### Código de localização (`lookupCode`)

- Alfanumérico, 6 caracteres, maiúsculo, gerado a partir do alfabeto `23456789ABCDEFGHJKLMNPQRSTUVWXYZ` (32 símbolos, exclui `0`/`O` e `1`/`I` pra evitar ambiguidade visual/leitura por telefone).
- Gerado no momento da criação do agendamento (Frente 2, já que é a rota que faz o insert); a Frente 1 só garante a coluna `@unique` no schema — a geração em si (com checagem de colisão e novo sorteio se já existir) é responsabilidade do código da rota, não do banco.
- ~1,07 bilhão de combinações (32⁶), suficiente para não ser previsível por tentativa simples; não há necessidade de mais entropia agora, já que a rota de consulta por código (Frente 2) não retorna dados do cliente — só horário, serviço (quando existir), barbearia e barbeiro.

### RLS

Habilitada já nesta frente, seguindo o padrão de `app_has_permission` (lido de `app.permissions`, setado via `SET LOCAL` em `with-permissions.ts` para toda rota autenticada):

Nova permissão no catálogo: `appointments.read` — "Ver os agendamentos de todas as barbearias." Não é `home.*`, então o `ADMIN` já recebe ela automaticamente pelo loop de auto-grant existente, sem nenhuma mudança no seed.

```sql
ALTER TABLE "Appointment" ENABLE ROW LEVEL SECURITY;

CREATE POLICY appointment_insert ON "Appointment" FOR INSERT
  WITH CHECK (true);

CREATE POLICY appointment_select_by_code ON "Appointment" FOR SELECT
  USING ("lookupCode" = current_setting('app.lookup_code', true));

CREATE POLICY appointment_select_own ON "Appointment" FOR SELECT
  USING (app_has_permission('schedule.read') AND "barberId" = current_setting('app.user_id', true));

CREATE POLICY appointment_select_all ON "Appointment" FOR SELECT
  USING (app_has_permission('appointments.read'));
```

Três policies de `SELECT` separadas (permissivas, por padrão — o Postgres junta com `OU` automaticamente quando há mais de uma pro mesmo comando, sem precisar escrever isso explicitamente):

- **`appointment_select_by_code`**: libera pra quem setar `app.lookup_code` igual ao `lookupCode` daquela linha (cliente sem login consultando o próprio agendamento).
- **`appointment_select_own`**: libera pra quem tiver `schedule.read` **e** for o próprio barbeiro da linha (`barberId` bate com `app.user_id`) — só a própria agenda, não a de colegas.
- **`appointment_select_all`**: libera geral pra quem tiver `appointments.read` (ex: `ADMIN`), **sem** precisar de `app.user_id` — resolve o caso de uma rota futura tipo "ver todos os agendamentos", que não faz sentido filtrar por um único barbeiro.

Cada uma nomeada e isolada deixa claro, olhando a definição da tabela no banco, qual regra libera o quê — em vez de uma condição só com `OR`s concatenados.

- **INSERT livre** (`WITH CHECK (true)`): a criação de agendamento é um fluxo público (cliente sem login marcando horário). Validações de conflito de horário, etc. ficam por conta da rota (Frente 2), não da RLS.
- Sem policy de UPDATE/DELETE nesta frente — não existe fluxo de cancelamento/edição ainda (fora de escopo da spec); são adicionadas quando esse fluxo for construído.
- `app.lookup_code` é setada pela rota de consulta pública (Frente 2, ainda não existe) via `SET LOCAL`. Nesta frente, só o schema/migration são criados — nada no código da API ainda seta essa variável.
- `app.user_id`: em vez de inflar `withPermissions` (compartilhada por `audit`/`barbershop`/`user`) com mais uma variável que só o módulo de agendamento usa, o projeto passa a ter duas camadas:
  - **Primitivo compartilhado** (`api/src/prisma/with-permissions.ts`): uma função baixo-nível, `setSessionVar(tx, name, value)`, que valida/escapa o valor antes do `SET LOCAL` (mesma preocupação de segurança que já existe hoje pra `app.permissions`, só generalizada pra qualquer variável). `withPermissions` (a função existente) passa a usar esse primitivo por baixo, mas sua assinatura e comportamento pra quem já a chama **não mudam em nada** — os 8 call-sites atuais continuam exatamente como estão.
  - **Função específica do módulo** (`api/src/appointment/with-appointment-context.ts`, criada na Frente 2, quando as rotas existirem): usa o primitivo pra setar `app.permissions` **e** `app.user_id` juntos, sempre, numa única transação — os dois parâmetros são obrigatórios na assinatura, então o TypeScript não deixa compilar nenhuma chamada que esqueça um dos dois. Nenhum outro módulo usa essa função; ela só existe dentro da pasta do agendamento.
  - Nesta Frente 1, só o primitivo (`setSessionVar`) é criado, já que é o que a migration/RLS depende para existir — a função específica da Frente 2 só faz sentido quando as rotas forem escritas.

### Arquivos afetados (Frente 1)

- `api/prisma/schema.prisma` (novo model `Appointment` + relações inversas em `User`/`Barbershop`).
- `api/src/seed.ts` (nova permissão `appointments.read` no catálogo).
- Nova migration (nome a definir na execução) com o `CREATE TABLE`, `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` e as quatro policies.
- `api/src/prisma/with-permissions.ts` (novo primitivo `setSessionVar`, usado internamente por `withPermissions` — comportamento externo inalterado).

## Dívida técnica registrada (fora desta execução)

Migrar os módulos que hoje usam a `withPermissions` genérica (`audit`, `barbershop`, `user`) pra funções próprias de cada um, seguindo o mesmo padrão de camadas adotado aqui pro agendamento: cada módulo com sua função específica (ex: `api/src/barbershop/with-barbershop-context.ts`, `api/src/user/with-user-context.ts`, `api/src/audit/with-audit-context.ts`), todas montadas por cima do primitivo compartilhado `setSessionVar`. Isso deixaria `withPermissions` genérica completamente aposentada, com cada pasta de módulo segregando sua própria transação/contexto. Não faz parte da execução desta spec — fica registrado como débito técnico pra uma spec futura.

## Frente 2 — Rotas

Novo módulo `api/src/appointment/`, registrado em `app.module.ts`.

### Geração do código (`lookupCode`)

`api/src/appointment/lookup-code.ts`: função `generateLookupCode()` sorteia 6 caracteres do alfabeto `23456789ABCDEFGHJKLMNPQRSTUVWXYZ`. O `AppointmentService.create` tenta o insert; se vier erro de unicidade (`P2025`/`P2002` do Prisma para constraint violada), sorteia outro código e tenta de novo (até 5 tentativas, depois lança erro).

### `POST /appointments` — criar agendamento (público, sem guard nenhum)

Body: `{ barbershopId, barberId, startAt, endAt, clientName, clientPhone, clientEmail }`.

`AppointmentService.create` valida (mesmo estilo de `UserService.create`, com `BadRequestException`):
- `barbershopId` existe.
- `barberId` é um `User` com `role === 'BARBER'` e vinculado àquela `barbershopId` via `BarbershopUser`.
- `startAt < endAt`.

Insere via `prisma.appointment.create(...)` direto (sem transação/contexto especial — a policy de INSERT é `WITH CHECK (true)`, não depende de `app.permissions`/`app.user_id`). Retorna o agendamento criado, incluindo `lookupCode`, pro cliente guardar.

### `GET /appointments/lookup/:code` — consultar por código (público, sem guard nenhum)

Usa uma função nova, `withLookupCode(prisma, code, fn)` (em `with-appointment-context.ts`), que seta só `app.lookup_code` via `setSessionVar` numa transação. A policy `appointment_select_by_code` libera a linha.

Retorno **sem** `clientName`/`clientPhone`/`clientEmail` (`select` explícito no Prisma, só `startAt`, `endAt`, `barbershop.name`, `barber.name`) — conforme decidido na spec, essa rota nunca expõe dado do cliente.

### `GET /appointments` — listar agendamentos (autenticado)

`@UseGuards(JwtAuthGuard, AppointmentPermissionGuard)`, só neste método (as outras duas rotas do mesmo controller não têm nenhum guard).

`AppointmentPermissionGuard` (novo, `api/src/appointment/appointment-permission.guard.ts`): libera se `request.user.permissions` incluir `schedule.read` **ou** `appointments.read` (diferente dos outros guards de permissão do projeto, que checam uma chave só por método — aqui são duas chaves alternativas, porque a rota serve tanto o barbeiro quanto o admin, e quem filtra qual conjunto de linhas cada um vê é a RLS, não o guard).

`AppointmentService.findAll` usa a função nova `withAppointmentContext(prisma, permissions, userId, fn)` (também em `with-appointment-context.ts`, descrita na Frente 1) pra rodar `tx.appointment.findMany()`. A RLS resolve sozinha se o resultado é "só meus agendamentos" (`schedule.read`) ou "todos" (`appointments.read`) — o service não precisa de nenhum `if` sobre isso.

### Arquivos afetados (Frente 2)

- `api/src/appointment/appointment.module.ts` (novo).
- `api/src/appointment/appointment.controller.ts` (novo) — as 3 rotas.
- `api/src/appointment/appointment.service.ts` (novo) — `create`, `findLookup`, `findAll`.
- `api/src/appointment/appointment-permission.guard.ts` (novo).
- `api/src/appointment/with-appointment-context.ts` (novo) — `withAppointmentContext` e `withLookupCode`, ambas construídas sobre `setSessionVar`.
- `api/src/appointment/lookup-code.ts` (novo) — `generateLookupCode`.
- `api/src/app.module.ts` (registra `AppointmentModule`).
- Specs (`.spec.ts`) correspondentes para service, guard e geração de código, seguindo o padrão de testes já usado nos outros módulos.
