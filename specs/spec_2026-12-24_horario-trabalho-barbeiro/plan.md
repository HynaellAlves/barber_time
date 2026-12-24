# Plano — Horário de trabalho do barbeiro

## Modelo (`api/prisma/schema.prisma`)

```prisma
enum Weekday {
  DOM
  SEG
  TER
  QUA
  QUI
  SEX
  SAB
}

model WorkSchedule {
  id           String   @id @default(uuid(7))
  userId       String
  barbershopId String
  weekday      Weekday
  startTime    DateTime @db.Time
  endTime      DateTime @db.Time
  closed       Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  user       User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  barbershop Barbershop @relation(fields: [barbershopId], references: [id], onDelete: Cascade)

  @@unique([userId, weekday])
}
```

- `barbershopId` vem do vínculo (`BarbershopUser`) do barbeiro no momento em que as 7 linhas são criadas — guardado direto na linha (denormalizado), em vez de precisar de um `JOIN`/`EXISTS` toda vez que alguém for ler/filtrar por barbershop (ex.: na spec da tela pública de marcação, pra achar o expediente de todos os barbeiros de uma barbershop específica). Como hoje um barbeiro só pertence a uma barbershop por vez (ver `DEBITOS.md`), não há ambiguidade de qual valor usar.
- `Barbershop` ganha a relação inversa `workSchedules WorkSchedule[]`.

- Sempre existem (no máximo) 7 linhas por barbeiro — uma por `weekday`. Um dia sem expediente é representado por `closed: true` (nunca por ausência de linha), então não existe DELETE neste módulo.
- `startTime`/`endTime` como `DateTime @db.Time` (tipo nativo do Postgres, só a parte de hora) — primeiro model do projeto a usar esse tipo. Quando `closed: true`, os valores não têm significado (mantidos só pra não precisar de colunas nullable); a API ignora/pode zerar.
- `User` ganha a relação inversa `workSchedules WorkSchedule[]`.
- `@@unique([userId, weekday])` garante uma linha por dia por barbeiro — não precisa de validação de sobreposição em código, o banco já impede duplicata.

## As 7 linhas são criadas automaticamente quando o usuário vira barbeiro

Em `user.service.ts`, nos pontos onde hoje se cria o vínculo `BarbershopUser` (dentro de `create()` e de `update()`, no mesmo bloco `if (data.role === 'BARBER' && data.barbershopId)`), inserir também, na mesma transação:

```ts
const WEEKDAYS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'] as const;

await tx.workSchedule.createMany({
  data: WEEKDAYS.map((weekday) => ({
    userId: user.id, // ou `id`, em update()
    barbershopId: data.barbershopId,
    weekday,
    startTime: new Date('1970-01-01T09:00:00Z'),
    endTime: new Date('1970-01-01T18:00:00Z'),
    closed: true,
  })),
  skipDuplicates: true, // idempotente: se o barbeiro já tinha as 7 linhas (ex.: só trocou de barbershop), não duplica nem sobrescreve
});
```

Isso insere sob o contexto de permissões de quem está criando/editando o usuário (admin, com `users.create`/`users.edit`), não sob `schedules.*` — por isso a policy de INSERT do `WorkSchedule` precisa aceitar essas duas permissões também (ver RLS abaixo), no mesmo padrão já usado na policy de SELECT do `Barbershop` (mesmo acoplamento já registrado em `DEBITOS.md`; não é resolvido agora, só reaproveitado aqui por consistência).

**Interação com o bug já registrado em `DEBITOS.md`** (trocar a barbershop de um barbeiro que continua BARBER não remove o vínculo antigo): como o `createMany` usa `skipDuplicates`, se um barbeiro trocar de barbershop, as 7 linhas de `WorkSchedule` já existentes **não** têm o `barbershopId` atualizado (o `skipDuplicates` só ignora, não sobrescreve). Ou seja, esse módulo herda a mesma inconsistência enquanto aquele débito não for corrigido. Não é motivo pra resolver os dois agora juntos (o débito já está escopado pra uma spec própria), mas vale deixar registrado aqui pra quando essa spec futura acontecer, revisar `WorkSchedule` também.

## Permissões (por ação, cada uma com escopo "all"/"own")

Quatro permissões novas no catálogo (seed). ADMIN recebe as duas `*all`; BARBER recebe as duas `*own`:

- `schedules.readall` / `schedules.readown`
- `schedules.editall` / `schedules.editown` — cobre criação das 7 linhas (interna, ver acima) e qualquer alteração de horário/fechamento de um dia. Sem `create`/`delete` expostos ao cliente: as linhas já existem sempre, só se edita.

## RLS

```sql
ALTER TABLE "WorkSchedule" ENABLE ROW LEVEL SECURITY;

CREATE POLICY work_schedule_select_all ON "WorkSchedule" FOR SELECT
  USING (app_has_permission('schedules.readall'));

CREATE POLICY work_schedule_select_own ON "WorkSchedule" FOR SELECT
  USING (
    app_has_permission('schedules.readown')
    AND "userId" = current_setting('app.user_id', true)
  );

-- Só usada internamente pela criação/edição de usuário (ver seção acima);
-- nenhuma rota deste módulo expõe INSERT.
CREATE POLICY work_schedule_insert ON "WorkSchedule" FOR INSERT
  WITH CHECK (
    app_has_permission('schedules.editall')
    OR app_has_permission('users.create')
    OR app_has_permission('users.edit')
  );

CREATE POLICY work_schedule_update_all ON "WorkSchedule" FOR UPDATE
  USING (app_has_permission('schedules.editall'))
  WITH CHECK (app_has_permission('schedules.editall'));

CREATE POLICY work_schedule_update_own ON "WorkSchedule" FOR UPDATE
  USING (
    app_has_permission('schedules.editown')
    AND "userId" = current_setting('app.user_id', true)
  )
  WITH CHECK (
    app_has_permission('schedules.editown')
    AND "userId" = current_setting('app.user_id', true)
  );
```

Sem policy de DELETE — não existe exclusão, só `UPDATE` (inclusive pra fechar um dia, via `closed: true`).

Diferente do `Service`, a policy `_own` aqui não precisa de `EXISTS` com `BarbershopUser`: o vínculo é direto (`userId` do próprio `WorkSchedule` já é o do barbeiro), sem precisar passar pela barbershop.

## Contexto de RLS (`api/src/work-schedule/with-work-schedule-context.ts`)

Mesmo padrão de `withServiceContext`: abre a transação via `withPermissions` e seta `app.user_id`.

```ts
import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { setSessionVar, withPermissions } from '../prisma/with-permissions.js';

export function withWorkScheduleContext<T>(
  prisma: PrismaService,
  permissions: string[],
  userId: string,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return withPermissions(prisma, permissions, async (tx) => {
    await setSessionVar(tx, 'app.user_id', userId);
    return fn(tx);
  });
}
```

## Módulo `api/src/work-schedule/`

- `work-schedule.service.ts` — `WorkScheduleService`:
  - `findAll(targetUserId: string, permissions: string[], callerUserId: string)` — lista as 7 linhas do `targetUserId` informado (RLS decide se a leitura é permitida: `*all` vê qualquer um, `*own` só se `targetUserId` bater com o próprio). Ordena por `weekday`.
  - `update(targetUserId: string, weekday: Weekday, data: { startTime, endTime, closed }, permissions: string[], callerUserId: string)` — `tx.workSchedule.update({ where: { userId_weekday: { userId: targetUserId, weekday } }, data })`, passando pelo `withWorkScheduleContext`.
- `work-schedule-permission.guard.ts` — `WorkSchedulePermissionGuard`: `GET` → `read`; `PATCH` → `edit`; libera se `permissions` incluir `schedules.{action}all` **ou** `schedules.{action}own`, mesmo estilo de `ServicePermissionGuard`.
- `work-schedule.controller.ts` — `@Controller('work-schedules')`, atrás de `@UseGuards(JwtAuthGuard, WorkSchedulePermissionGuard)`:
  - `GET /work-schedules?userId=:id` — `userId` opcional; se omitido, usa o próprio `req.user.userId` (caso de uso do barbeiro vendo o próprio expediente sem precisar saber o próprio id).
  - `PATCH /work-schedules/:userId/:weekday` — `:weekday` é a sigla (`DOM`..`SAB`); body `{ startTime: string, endTime: string, closed: boolean }` (horários em `"HH:mm"`, convertidos pro `Date` de `@db.Time` no service).
- `work-schedule.module.ts` — importa `AuthModule` e `AuditModule`, mesmo padrão de `ServiceModule`.

## Auditoria

`AuditService` ganha `recordWorkSchedule(userId, action, schedule, permissions)`, chamado pelo controller após `update` (ação `'EDIT'`).

## Frontend (`web/`)

- Tela de gestão do próprio expediente, acessível tanto em `/admin` (pra editar o expediente de qualquer barbeiro) quanto em `/barber` (pro barbeiro editar o próprio) — ou, seguindo o padrão já usado em `/services`, uma única tela compartilhada em `web/app/(shell)/work-schedule/`, que decide o que mostrar com base nas permissões do usuário logado (`*all` vê um seletor de barbeiro; `*own` já carrega direto o próprio).
- Lista das 7 linhas, ordenadas DOM→SAB e exibidas com o nome do dia por extenso (a sigla do banco é só a chave, não some desse jeito na tela), cada uma com toggle "aberto/fechado" e, quando aberto, campos de horário de início/fim (inputs `type="time"`, formato 24h).
- Nova rota proxy em `web/app/api/work-schedules/` (`GET` com querystring `userId`, e `web/app/api/work-schedules/[userId]/[weekday]/` pro `PATCH`).
- Novo item de navegação em `navItems.ts` (`permission: ["schedules.readall", "schedules.readown"]`).

## Testes

Novos arquivos espelhando os do módulo de serviços: `work-schedule.service.spec.ts`, `work-schedule-permission.guard.spec.ts`, `with-work-schedule-context.spec.ts`. Cobrir: guard libera cada ação com a permissão `_all` ou `_own` correspondente; `withWorkScheduleContext` seta `app.permissions` e `app.user_id`; `update` chama `tx.workSchedule.update` com o `where` composto correto.

## Etapa 5 (varredura)

Mesma sequência das specs anteriores: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm audit --omit=dev`, mais teste manual ponta a ponta (admin e barbeiro) como feito na spec de catálogo de serviços.
