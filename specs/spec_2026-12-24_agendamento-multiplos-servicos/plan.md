# Plano: Base de dados para agendamento com múltiplos serviços e intervalo de slot por barbeiro

## Arquivos afetados

1. `api/prisma/schema.prisma`
2. Nova migração Prisma (gerada via `prisma migrate dev`)
3. `api/src/user/user.service.ts` / `user.service.spec.ts`
4. `api/src/appointment/appointment.service.ts` / `appointment.controller.ts` /
   `appointment.service.spec.ts`
5. `DEBITOS.md` (novo débito registrado, conforme decidido)

## 1. Schema

```prisma
model BarbershopUser {
  id                  String   @id @default(uuid(7))
  barbershopId        String
  userId              String
  slotIntervalMinutes Int      @default(30)
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt

  barbershop Barbershop @relation(fields: [barbershopId], references: [id], onDelete: Cascade)
  user       User       @relation(fields: [userId], references: [id])

  @@unique([barbershopId, userId])
}

model AppointmentService {
  id            String   @id @default(uuid(7))
  appointmentId String
  serviceId     String
  price         Decimal  @db.Decimal(10, 2)
  createdAt     DateTime @default(now())

  appointment Appointment @relation(fields: [appointmentId], references: [id], onDelete: Cascade)
  service     Service     @relation(fields: [serviceId], references: [id])

  @@unique([appointmentId, serviceId])
}
```

- `Appointment` ganha `services AppointmentService[]` (back-relation).
- `Service` ganha `appointments AppointmentService[]` (back-relation).
- `price` na junção é o **snapshot** do `Service.price` no momento da
  criação do agendamento (decisão já confirmada).
- `@@unique([appointmentId, serviceId])` impede o mesmo serviço aparecer
  duas vezes no mesmo agendamento — assunção aceita (catálogo de serviços
  não tem conceito de quantidade; "2x corte" não é um caso de uso hoje).
- `onDelete: Cascade` em `appointmentId` (apaga a junção se o agendamento
  for apagado); sem cascade em `serviceId` (serviços são desativados via
  `deactivatedAt`, nunca apagados de fato, então não há cenário de cascade
  necessário ali).
- **RLS de `AppointmentService`**: não é livre (`WITH CHECK (true)`) como
  a de `Appointment` — a policy de INSERT confia no **código do
  agendamento relacionado**, não em "qualquer um pode inserir":
  ```sql
  ALTER TABLE "AppointmentService" ENABLE ROW LEVEL SECURITY;

  CREATE POLICY appointment_service_insert ON "AppointmentService" FOR INSERT
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM "Appointment" a
        WHERE a.id = "appointmentId"
          AND a."lookupCode" = current_setting('app.lookup_code', true)
      )
    );

  CREATE POLICY appointment_service_select_by_code ON "AppointmentService" FOR SELECT
    USING (
      EXISTS (
        SELECT 1 FROM "Appointment" a
        WHERE a.id = "appointmentId"
          AND a."lookupCode" = current_setting('app.lookup_code', true)
      )
    );
  ```
  Isso só permite inserir/ler uma linha de `AppointmentService` dentro da
  mesma transação que já setou `app.lookup_code` pro código do
  agendamento que ela referencia — exatamente o mesmo mecanismo de
  confiança que `Appointment` já usa, sem abrir uma política solta nova.
  Como a criação das linhas acontece dentro do mesmo `withLookupCode(...)`
  usado para corrigir o bug do `Appointment` (mesma transação, mesmo
  código), isso funciona naturalmente sem esforço extra.
  Policies de leitura administrativa mais amplas (ex.: um admin listando
  todos os serviços de todos os agendamentos via `appointments.read`) não
  são criadas nesta spec — ficam para quando a Etapa 3 (tela de marcação)
  realmente precisar exibir isso.

Migração gerada localmente via `npx prisma migrate dev --name
add_appointment_service_and_slot_interval` e aplicada ao Render via
`npx prisma migrate deploy` na Etapa 4/5 (mesmo processo já usado nas specs
anteriores).

## 2. `user.service.ts`

```ts
interface CreateUserInput {
  // ...campos existentes
  slotIntervalMinutes?: number;
}

interface UpdateUserInput {
  // ...campos existentes
  slotIntervalMinutes?: number;
}
```

### `create()`

- Validação nova: se `data.slotIntervalMinutes !== undefined` e
  `data.role !== 'BARBER'` → `BadRequestException('Apenas usuários BARBER
  podem ter slotIntervalMinutes.')`.
- No bloco que já cria o `barbershopUser` quando `role === 'BARBER' &&
  barbershopId`, incluir `slotIntervalMinutes` nos dados, usando o valor
  enviado ou deixando o Prisma aplicar o padrão (`30`) se omitido — **sem
  validação adicional de range nesta spec** (ex.: mínimo/máximo de
  minutos); não foi pedido e não bloqueia o objetivo da spec.

### `update()`

- Validação nova: se `data.slotIntervalMinutes !== undefined` e
  `roleFinal !== 'BARBER'` → mesmo `BadRequestException` acima.
- Já confirmado (verificado no código existente) que todo `BARBER` que
  chega a este ponto tem `barbershopId` informado ou vínculo já existente
  (`temVinculoExistente`) — nenhum caso real de "sem onde guardar" para
  quem é de fato `BARBER`.
- Persistência:
  - Se `data.barbershopId` foi informado: o `upsert` de `barbershopUser`
    já existente passa a incluir `slotIntervalMinutes` tanto no `create`
    quanto no `update`, quando o campo foi enviado.
  - Se `data.slotIntervalMinutes` foi informado **sem** `data.barbershopId`
    (ajustar o intervalo de um barbeiro já vinculado, sem trocar de
    barbearia): como um barbeiro pode, em tese, ter mais de um vínculo
    (`BarbershopUser`) ao longo do tempo (nada no fluxo atual impede isso),
    exigir que `user.barbershopLinks.length === 1` para aplicar a
    atualização direta nesse único vínculo; com mais de um vínculo,
    lançar `BadRequestException('Informe barbershopId para atualizar o
    intervalo quando o usuário tiver mais de um vínculo.')`. Com exatamente
    0 vínculos, o caso já é coberto pela validação de "role/barbershopId
    obrigatório" existente (não deveria ser alcançável para um `BARBER`
    real).

### Débito registrado (`DEBITOS.md`)

- `POST /users` aceita `slotIntervalMinutes` de forma simples (mesma
  validação de role, mesmo default do banco), mas sem revisão mais
  aprofundada de UX/validação adicional — a pedido do usuário, fica como
  item para revisão futura.

## 3. `appointment.service.ts` / `appointment.controller.ts`

### Validação e persistência

```ts
interface CreateAppointmentBody {
  // ...campos existentes
  serviceIds: string[]; // não vazio
}
```

- Validação nova em `create()`:
  - `serviceIds` deve ter ao menos 1 elemento → senão
    `BadRequestException('Informe ao menos um serviço.')`.
  - Buscar os `Service` por `id` (`findMany` com `where: { id: { in:
    serviceIds }, barbershopId: data.barbershopId, deactivatedAt: null
    }`); se a quantidade retornada for diferente de
    `serviceIds.length`, pelo menos um serviço não existe, está
    desativado, ou não pertence à barbearia informada →
    `BadRequestException('Um ou mais serviços informados são inválidos
    para essa barbershop.')`.
- Após criar o `Appointment` (dentro do mesmo laço de retry do
  `lookupCode`), persistir a junção via `tx.appointmentService.createMany`
  (não `create` — evita o problema de `RETURNING` acionar a policy de
  `SELECT`, já identificado e corrigido nesta mesma base de código na
  spec do horário de trabalho), com `price` igual ao `Service.price`
  consultado acima (snapshot).

### Bug pré-existente confirmado durante o planejamento

Lendo `appointment.service.ts`, `create()` chama
`this.prisma.appointment.create(...)` **diretamente**, sem nenhum wrapper
de contexto (`withAppointmentContext`/`withLookupCode`) e sem nenhuma
`session var` setada. A policy de `INSERT` em `Appointment` é livre
(`WITH CHECK (true)`), mas o `.create()` do Prisma sempre faz
`INSERT ... RETURNING`, e a policy de `SELECT` de `Appointment` **não**
tem nenhum caso permissivo para "sem contexto nenhum" — as 3 policies de
SELECT exigem `app.lookup_code` batendo, ou `schedule.read` + ser o
próprio barbeiro, ou `appointments.read`. Mesmo padrão do bug de
`AuditLog` já corrigido nesta base (RETURNING aciona SELECT).

**Confirmado por reprodução direta contra o Render** (app role, sem
nenhuma session var setada, replicando exatamente a chamada de
`create()`): a inserção falha com `P2039` / `new row violates row-level
security policy for table "Appointment"`. Testado também o fix proposto —
`$transaction` setando `app.lookup_code` com o mesmo código do insert
antes de chamar `.create()` — e a inserção passou a funcionar
normalmente, pois a policy `appointment_select_by_code` compara
`lookupCode` com `current_setting('app.lookup_code', true)`.

Como os testes de `appointment.service.spec.ts` mockam o Prisma
inteiramente, esse cenário nunca foi exercitado contra o Postgres real —
`POST /appointments` está quebrado hoje em produção (nunca testado
manualmente contra o Render). **É um bug pré-existente, fora do objetivo
original desta spec**, mas como vou mexer exatamente nesta função mesmo
assim, a correção entra na mesma mudança (não faz sentido reintroduzir/
perpetuar um bug confirmado num código que já estou editando):

- Envolver a chamada em `withLookupCode(this.prisma, code, (tx) =>
  tx.appointment.create({...}))` — reaproveita a função já existente no
  arquivo, sem necessidade de uma nova.
- A criação das linhas de `AppointmentService` (via `createMany`, sem
  `RETURNING`) não tem esse problema de qualquer forma.

Dados de teste da reprodução (`lookupCode` `REPRO1`/`REPRO2`) já foram
removidos do banco; scripts ad-hoc usados já foram apagados.

Esse achado e sua correção serão documentados no `relat.md` como desvio
encontrado na execução, igual ao padrão já usado nesta mesma base para o
bug do `AuditLog`.

## 4. Testes

### `user.service.spec.ts`
- `create()`: `slotIntervalMinutes` para `role !== 'BARBER'` lança erro;
  para `BARBER` com `barbershopId`, é persistido no `barbershopUser.create`.
- `update()`: mesmas validações de role; atualização via `barbershopId`
  presente; atualização sem `barbershopId` com exatamente 1 vínculo
  existente; erro quando há mais de 1 vínculo e `barbershopId` não foi
  informado.

### `appointment.service.spec.ts`
- `serviceIds` vazio → erro.
- `serviceIds` com id inexistente/desativado/de outra barbershop → erro.
- Caso válido: `Appointment` criado e `appointmentService.createMany`
  chamado com os preços corretos (snapshot do `Service.price` mockado).
- Caso do fix de `withLookupCode` (se confirmado necessário): teste
  verificando que a sessão de `app.lookup_code` é setada com o mesmo
  código usado no insert.

## Validação (Etapa 5)

- `npx tsc --noEmit`, `oxlint --type-aware`, `vitest run --pool=forks`,
  `nest build` em `api/`.
- Aplicar a migração no Render (`npx prisma migrate deploy`) e confirmar
  via reprodução direta (scripts ad-hoc em `.scratch/`, removidos depois)
  que `POST /appointments` com `serviceIds` funciona de ponta a ponta
  contra o banco real — não só contra os mocks dos testes unitários,
  dado o histórico de bugs de RLS só visíveis em produção nesta base.
- Checar se `PATCH /users/:id` com `slotIntervalMinutes` reflete
  corretamente no banco (via `GET /users` ou consulta direta).
