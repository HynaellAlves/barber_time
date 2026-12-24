# Plano — Catálogo de serviços

## Modelo (`api/prisma/schema.prisma`)

```prisma
model Service {
  id              String    @id @default(uuid(7))
  barbershopId    String
  name            String
  durationMinutes Int
  price           Decimal   @db.Decimal(10, 2)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  deactivatedAt   DateTime?

  barbershop Barbershop @relation(fields: [barbershopId], references: [id], onDelete: Cascade)
}
```

- `deactivatedAt` segue o mesmo padrão já usado em `User`/`Profile`: desativação é lógica (soft), não existe rota de exclusão definitiva. Rotas: criar, listar, editar, desativar, reativar — sem `DELETE`.
- `Barbershop` ganha a relação inversa `services Service[]`.

## Permissões (por ação, cada uma com escopo "all"/"own")

Seis permissões novas no catálogo (seed), uma por combinação de ação × escopo. ADMIN recebe as três `_all`; BARBER recebe as três `_own`:

- `services.readall` / `services.readown`
- `services.createall` / `services.createown`
- `services.editall` / `services.editown` — cobre também desativar/reativar, que são tratadas como uma edição (`deactivatedAt`), não como ação própria.

## RLS

Uma policy por comando (SELECT/INSERT/UPDATE) × escopo — seis no total. Sem policy de DELETE (não existe exclusão definitiva, só `UPDATE` setando `deactivatedAt`):

```sql
ALTER TABLE "Service" ENABLE ROW LEVEL SECURITY;

CREATE POLICY service_select_all ON "Service" FOR SELECT
  USING (app_has_permission('services.readall'));

CREATE POLICY service_select_own ON "Service" FOR SELECT
  USING (
    app_has_permission('services.readown')
    AND EXISTS (
      SELECT 1 FROM "BarbershopUser" bu
      WHERE bu."barbershopId" = "Service"."barbershopId"
        AND bu."userId" = current_setting('app.user_id', true)
    )
  );

CREATE POLICY service_insert_all ON "Service" FOR INSERT
  WITH CHECK (app_has_permission('services.createall'));

CREATE POLICY service_insert_own ON "Service" FOR INSERT
  WITH CHECK (
    app_has_permission('services.createown')
    AND EXISTS (
      SELECT 1 FROM "BarbershopUser" bu
      WHERE bu."barbershopId" = "Service"."barbershopId"
        AND bu."userId" = current_setting('app.user_id', true)
    )
  );

CREATE POLICY service_update_all ON "Service" FOR UPDATE
  USING (app_has_permission('services.editall'))
  WITH CHECK (app_has_permission('services.editall'));

CREATE POLICY service_update_own ON "Service" FOR UPDATE
  USING (
    app_has_permission('services.editown')
    AND EXISTS (
      SELECT 1 FROM "BarbershopUser" bu
      WHERE bu."barbershopId" = "Service"."barbershopId"
        AND bu."userId" = current_setting('app.user_id', true)
    )
  )
  WITH CHECK (
    app_has_permission('services.editown')
    AND EXISTS (
      SELECT 1 FROM "BarbershopUser" bu
      WHERE bu."barbershopId" = "Service"."barbershopId"
        AND bu."userId" = current_setting('app.user_id', true)
    )
  );
```

O Postgres junta as duas policies permissivas de cada comando com `OR`: admin vê/gerencia tudo; barbeiro só o que está vinculado à sua barbershop, mesmo tendo a mesma rota disponível na API.

## Contexto de RLS (`api/src/service/with-service-context.ts`)

Segue o padrão já usado em `appointment`: abre a transação via `withPermissions` (sem duplicar a filtragem de permissões) e seta `app.user_id`, exigido pelas policies `service_select_own`, `service_insert_own` e `service_update_own`.

```ts
import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { setSessionVar, withPermissions } from '../prisma/with-permissions.js';

export function withServiceContext<T>(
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

## Módulo `api/src/service/`

- `service.service.ts` — `ServiceService` com `create`, `findAll`, `update`, `deactivate`, `reactivate`, todos passando por `withServiceContext(this.prisma, permissions, userId, fn)`. `create`/`update` validam que `barbershopId` existe (mesmo estilo de `BarbershopService`/`UserService`); a restrição de "é a barbershop do próprio barbeiro" fica só por conta da RLS (não duplicada em código), já que isso é exatamente o que as policies `_own` resolvem.
- `service-permission.guard.ts` — `ServicePermissionGuard`: mapeia a rota pra uma ação (`POST /services` → `create`; `GET /services` → `read`; `PATCH /services/:id`, `POST /services/:id/deactivate` e `POST /services/:id/reactivate` → `edit`, mesmo estilo de `UserPermissionGuard` pro deactivate/reactivate) e libera se `request.user.permissions` incluir `services.{action}all` **ou** `services.{action}own`; `ForbiddenException` caso contrário.
- `service.controller.ts` — `@Controller('services')`, todas as rotas atrás de `@UseGuards(JwtAuthGuard, ServicePermissionGuard)`:
  - `POST /services`
  - `GET /services`
  - `PATCH /services/:id`
  - `POST /services/:id/deactivate`
  - `POST /services/:id/reactivate`
- `service.module.ts` — importa `AuthModule` e `AuditModule`, mesmo padrão de `BarbershopModule`.

## Auditoria

`AuditService` ganha `recordService(userId, action, service, permissions)`, espelhando `recordBarbershop`/`recordUser`. Chamado pelo controller depois de cada mutação (`CREATE`, `EDIT`, `DEACTIVATE`, `REACTIVATE`).

## Frontend (`web/`)

- Tela de gestão de serviços, acessível tanto em `/admin` quanto em `/barber` (o conteúdo listado já vem filtrado pela API/RLS conforme o perfil logado — a tela não precisa saber se é admin ou barbeiro, só chama `GET /services`).
- Formulário de criar/editar: nome, duração (minutos), preço, barbershop (seletor, só visível/necessário pro admin — pro barbeiro, a barbershop já é implícita pelo vínculo dele, a definir na implementação se há mais de uma opção).
- Ação de desativar/reativar na listagem, mesmo padrão já usado na tela de usuários.
- Nova rota proxy em `web/app/api/services/` (e `web/app/api/services/[id]/` para edit/deactivate/reactivate), mesmo padrão das rotas proxy existentes.

## Testes

Novos arquivos de teste espelhando os módulos existentes: `service.service.spec.ts`, `service-permission.guard.spec.ts`, `with-service-context.spec.ts`. Cobrir especificamente: guard libera cada ação com a permissão `_all` ou `_own` correspondente e bloqueia sem nenhuma das duas (incluindo os casos de `deactivate`/`reactivate` mapeados pra `edit`); `withServiceContext` seta `app.permissions` e `app.user_id` corretamente.

## Etapa 5 (varredura)

Mesma sequência das specs anteriores: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm audit --omit=dev`.
