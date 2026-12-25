# Plano técnico: Hard delete de serviços (com snapshot em AppointmentService)

Referência: `spec.md` nesta mesma pasta. Este plano cobre cada arquivo
tocado, com o diff de código exato.

## 1. `api/prisma/contract.prisma`

### 1.1 `AppointmentService` — novas colunas + FK nullable

```diff
   model AppointmentService {
     id            String                           @id(map: "AppointmentService_pkey") @onCreate(uuid(7))
     appointmentId String
-    serviceId     String
+    serviceId     String?
+    name          String?
+    durationMinutes Int?
     price         Decimal(precision: 10, scale: 2)
+    paymentMethod String?
     createdAt     DateTime(storage: timestamp)     @default(now())
     appointment   Appointment                      @relation(fields: [appointmentId], references: [id], onDelete: Cascade, onUpdate: Cascade, map: "AppointmentService_appointmentId_fkey", index: "AppointmentService_appointmentId_serviceId_key")
-    service       Service                          @relation(fields: [serviceId], references: [id], onDelete: Restrict, onUpdate: Cascade, map: "AppointmentService_serviceId_fkey", index: false)
+    service       Service?                         @relation(fields: [serviceId], references: [id], onDelete: SetNull, onUpdate: Cascade, map: "AppointmentService_serviceId_fkey", index: false)

     @@index([appointmentId, serviceId], map: "AppointmentService_appointmentId_serviceId_key", unique: true)
     @@rls
   }
```

`name`/`durationMinutes` ficam **opcionais** (sem backfill — linhas
existentes ficam `NULL`; só agendamentos criados a partir desta
mudança têm o snapshot preenchido, por decisão do dono, que vai limpar
manualmente os agendamentos antigos antes do deploy). `paymentMethod`
também fica opcional e não é lido/gravado por nenhum código nesta
spec — só abre espaço no schema.

### 1.2 `Service` — relação correspondente vira opcional

A linha `appointmentServices AppointmentService[]` em `Service` não
muda de tipo (continua lista), só o lado `serviceId` em
`AppointmentService` é que passa a `String?`.

### 1.3 Nova policy `policy_delete` em `Service`

Mesmo padrão de `service_update_all`/`service_update_own`, trocando a
permissão checada:

```prisma
policy_delete service_delete_all {
  target = Service
  roles = [public]
  using = sql`app_has_permission('services.deleteall'::text)`
  @@map("service_delete_all")
}

policy_delete service_delete_own {
  target = Service
  roles = [public]
  using = sql`
(app_has_permission('services.deleteown'::text) AND (EXISTS ( SELECT 1
   FROM "BarbershopUser" bu
  WHERE ((bu."barbershopId" = "Service"."barbershopId") AND (bu."userId" = current_setting('app.user_id'::text, true))))))
`
  @@map("service_delete_own")
}
```

(`policy_delete` só precisa de `using`, não de `withCheck` — mesmo
padrão de `barbershop_delete`/`barbershop_user_delete` já existentes
no contrato.)

### 1.4 Migração

Sem backfill: todas as colunas novas (`name`, `durationMinutes`,
`paymentMethod`) nascem opcionais, e a troca da FK
(`Restrict` → `SetNull`, `serviceId` opcional) é direta. A migração
gerada automaticamente por `prisma contract emit` + `prisma db
migrate` já cobre isso sem precisar de edição manual — não há `SET
NOT NULL`, nem `UPDATE`/backfill nenhum. Linhas existentes de
`AppointmentService` ficam com `name`/`durationMinutes`/`paymentMethod`
em `NULL` (o dono vai limpar os agendamentos antigos manualmente antes
do deploy, separado desta spec).

## 2. Backend (`api/`)

### 2.1 `src/appointment/appointment.service.ts`

`create()` — snapshot completo:

```diff
           await tx.orm.public.AppointmentService.createAndCount(
             services.map((service) => ({
               appointmentId: appointment.id,
               serviceId: service.id,
+              name: service.name,
+              durationMinutes: service.durationMinutes,
               price: service.price,
             })),
           );
```

`findByLookupCode()` — para de depender do join:

```diff
   async findByLookupCode(code: string) {
     return withLookupCode(this.prisma, code, (tx) =>
       tx.orm.public.Appointment
         .where((a) => a.lookupCode.eq(code))
         .select('id', 'startAt', 'endAt')
         .include('barbershop', (b) => b.select('name'))
         .include('barber', (b) => b.select('name'))
-        .include('appointmentServices', (as) =>
-          as.select('price').include('service', (s) => s.select('name')),
-        )
+        .include('appointmentServices', (as) => as.select('name', 'price'))
         .first(),
     );
   }
```

### 2.2 `src/service/service.service.ts` — novo `hardDelete`

```ts
async hardDelete(id: string, permissions: string[], userId: string) {
  const result = await withServiceContext(this.prisma, permissions, userId, (tx) =>
    tx.orm.public.Service.where({ id }).deleteFirst(),
  );
  if (!result) {
    throw new NotFoundException('Serviço não encontrado.');
  }
  return result;
}
```

`deactivate()`/`reactivate()` ficam exatamente como estão hoje (sem
nenhuma mudança) — só o controller muda.

### 2.3 `src/service/service.controller.ts`

```diff
-import { Body, Controller, Param, Patch, Post, Get, Req, UseGuards } from '@nestjs/common';
+import { Body, Controller, Delete, Param, Patch, Get, Req, UseGuards } from '@nestjs/common';

 interface UpdateServiceBody {
   name?: string;
   durationMinutes?: number;
   price?: number;
 }

+interface UpdateServiceStatusBody {
+  active: boolean;
+}
+
 @Controller('services')
 @UseGuards(JwtAuthGuard, ServicePermissionGuard)
 export class ServiceController {
   ...
-  @Post(':id/deactivate')
-  async deactivate(@Param('id') id: string, @Req() req: RequestWithUser) {
-    const result = await this.serviceService.deactivate(id, req.user.permissions, req.user.userId);
-    await this.auditService.recordService(req.user.userId, 'DEACTIVATE', result, req.user.permissions);
-    return result;
-  }
-
-  @Post(':id/reactivate')
-  async reactivate(@Param('id') id: string, @Req() req: RequestWithUser) {
-    const result = await this.serviceService.reactivate(id, req.user.permissions, req.user.userId);
-    await this.auditService.recordService(req.user.userId, 'REACTIVATE', result, req.user.permissions);
-    return result;
-  }
+  @Patch(':id/status')
+  async updateStatus(
+    @Param('id') id: string,
+    @Body() body: UpdateServiceStatusBody,
+    @Req() req: RequestWithUser,
+  ) {
+    const result = body.active
+      ? await this.serviceService.reactivate(id, req.user.permissions, req.user.userId)
+      : await this.serviceService.deactivate(id, req.user.permissions, req.user.userId);
+    await this.auditService.recordService(
+      req.user.userId,
+      body.active ? 'REACTIVATE' : 'DEACTIVATE',
+      result,
+      req.user.permissions,
+    );
+    return result;
+  }
+
+  @Delete(':id')
+  async hardDelete(@Param('id') id: string, @Req() req: RequestWithUser) {
+    const result = await this.serviceService.hardDelete(id, req.user.permissions, req.user.userId);
+    await this.auditService.recordService(req.user.userId, 'DELETE', result, req.user.permissions);
+    return result;
+  }
 }
```

(`Patch(':id')` genérico de `update()` continua existindo sem mudança,
só a rota `:id/status` é nova.)

### 2.4 `src/service/service-permission.guard.ts`

```diff
 const ACTION_BY_METHOD: Record<string, string> = {
   POST: 'create',
   GET: 'read',
   PATCH: 'edit',
+  DELETE: 'delete',
 };

 @Injectable()
 export class ServicePermissionGuard implements CanActivate {
   canActivate(context: ExecutionContext): boolean {
     const request = context.switchToHttp().getRequest();
-    const url: string = request.route?.path ?? request.url;
-
-    const action =
-      request.method === 'POST' && /\/(deactivate|reactivate)$/.test(url)
-        ? 'edit'
-        : ACTION_BY_METHOD[request.method];
+    const action = ACTION_BY_METHOD[request.method];

     const permissions: string[] = request.user?.permissions ?? [];
```

(A rota `PATCH :id/status` já cai na regra genérica `PATCH → edit`,
então não precisa de nenhum caso especial — por isso o regex antigo é
removido, não substituído.)

### 2.5 `src/seed.ts`

```diff
   { key: 'services.editall', description: 'Editar/desativar/reativar serviços de qualquer barbearia.' },
   { key: 'services.editown', description: 'Editar/desativar/reativar serviços das próprias barbearias.' },
+  { key: 'services.deleteall', description: 'Excluir permanentemente serviços de qualquer barbearia.' },
+  { key: 'services.deleteown', description: 'Excluir permanentemente serviços das próprias barbearias.' },
```

```diff
       const barberOwnKeys = [
         'services.readown',
         'services.createown',
         'services.editown',
+        'services.deleteown',
         'schedules.readown',
         'schedules.editown',
       ];
```

(`ADMIN` ganha `services.deleteall`/`services.deleteown` automaticamente
via o loop existente sobre `Permission.all()` — nenhuma mudança extra
necessária para o perfil `ADMIN`.)

## 3. Frontend (`web/`)

### 3.1 `app/api/services/[id]/status/route.ts` (novo)

```ts
import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const token = (await cookies()).get("token")?.value;
  const { id } = await params;
  const payload = await request.json();

  const res = await fetch(`${API_URL}/services/${id}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
```

### 3.2 Remover

- `app/api/services/[id]/deactivate/route.ts`
- `app/api/services/[id]/reactivate/route.ts`

### 3.3 `app/api/services/[id]/route.ts` — adicionar `DELETE`

```diff
+export async function DELETE(
+  _request: Request,
+  { params }: { params: Promise<{ id: string }> },
+) {
+  const token = (await cookies()).get("token")?.value;
+  const { id } = await params;
+
+  const res = await fetch(`${API_URL}/services/${id}`, {
+    method: "DELETE",
+    headers: { Authorization: `Bearer ${token}` },
+  });
+
+  const body = await res.json();
+  return Response.json(body, { status: res.status });
+}
```

### 3.4 `app/(shell)/services/ServiceActions.tsx`

- `canManage()` continua igual (`editall`/`editown`), passa a controlar
  só editar/desativar/reativar.
- Nova função `canDelete(permissions)` checando
  `services.deleteall`/`services.deleteown`.
- `deactivate()`/`reactivate()` trocam de endpoint:

```diff
   async function deactivate() {
     setDeactivating(true);
-    const res = await apiFetch(`/api/services/${service.id}/deactivate`, { method: "POST" });
+    const res = await apiFetch(`/api/services/${service.id}/status`, {
+      method: "PATCH",
+      headers: { "Content-Type": "application/json" },
+      body: JSON.stringify({ active: false }),
+    });
     ...
   }

   async function reactivate() {
     setReactivating(true);
-    const res = await apiFetch(`/api/services/${service.id}/reactivate`, { method: "POST" });
+    const res = await apiFetch(`/api/services/${service.id}/status`, {
+      method: "PATCH",
+      headers: { "Content-Type": "application/json" },
+      body: JSON.stringify({ active: true }),
+    });
     ...
   }
```

- Novo bloco, dentro do mesmo componente `ServiceActionButtons`:

```tsx
const [deleting, setDeleting] = useState(false);
const [confirmingDelete, setConfirmingDelete] = useState(false);
const canRemove = canDelete(me?.permissions);

async function hardDelete() {
  setDeleting(true);
  const res = await apiFetch(`/api/services/${service.id}`, { method: "DELETE" });

  if (!res.ok) {
    toast("Erro ao excluir serviço.", "error");
    setDeleting(false);
    return;
  }

  toast("Serviço excluído permanentemente.", "success");
  router.refresh();
  onClose();
}
```

No JSX, ao lado dos botões existentes (sempre visível quando
`canRemove`, ativo ou desativado):

```tsx
{canRemove && (
  <Button variant="danger" icon={Trash2} onClick={() => setConfirmingDelete(true)}>
    Excluir permanentemente
  </Button>
)}

{confirmingDelete && (
  <ConfirmModal
    title="Excluir serviço permanentemente"
    message={`Excluir "${service.name}" para sempre? Essa ação não pode ser desfeita.`}
    icon={Trash2}
    loading={deleting}
    onConfirm={hardDelete}
    onClose={() => setConfirmingDelete(false)}
  />
)}
```

(`Trash2` importado de `lucide-react`, ao lado dos ícones já
importados.)

### 3.5 `app/consulta/ConsultaForm.tsx`

```diff
               <ul className="flex flex-col gap-1 border-t border-border-subtle pt-3">
                 {resultado.services.map((s, i) => (
                   <li key={i} className="flex justify-between">
-                    <span>{s.service.name}</span>
+                    <span>{s.name}</span>
                     <span>{formatCurrency(Number(s.price))}</span>
                   </li>
                 ))}
               </ul>
```

(E o tipo local de `resultado.services[i]` — onde declarado no mesmo
arquivo — troca de `{ service: { name: string }; price: string }` para
`{ name: string; price: string }`, refletindo a resposta nova de
`findByLookupCode`.)

## 4. Testes

- **`api/src/appointment/appointment.service.spec.ts`**: no teste de
  `create()`, assertar que `AppointmentService.createAndCount` é
  chamado com `name`/`durationMinutes` também. No teste de
  `findByLookupCode()`, ajustar o mock de retorno para o novo formato
  (`appointmentServices: [{ name, price }]`, sem `service` aninhado) e
  assertar que o resultado expõe `name` direto.
- **`api/src/service/service.service.spec.ts`**: novo `describe('hardDelete')`
  cobrindo (a) delete bem-sucedido chamando `withServiceContext` +
  `.deleteFirst()`, (b) `NotFoundException` quando `deleteFirst`
  retorna `null`/`undefined` — mesmo padrão dos testes existentes de
  `deactivate`/`reactivate`.
- **`api/src/service/service-permission.guard.spec.ts`**: remover
  qualquer teste que cubra o regex antigo de
  `deactivate|reactivate`; adicionar casos para `DELETE` (permitido com
  `services.deleteall`/`deleteown`, negado sem) e para `PATCH .../status`
  (cai na regra genérica `edit`, sem caso especial).
- **`web/app/consulta/ConsultaForm.test.tsx`**: ajustar mocks de
  resposta de `/api/public-booking/...` removendo o nível `service: {}`
  aninhado, usando `name` direto.
- **Novo teste para `ServiceActions.tsx`** (não existia antes): cobrir
  o botão "Excluir permanentemente" — aparece só com
  `services.deleteall`/`deleteown`, aparece tanto para serviço ativo
  quanto desativado, abre `ConfirmModal`, chama `DELETE
  /api/services/:id` ao confirmar. Também cobrir que `deactivate()`/
  `reactivate()` agora chamam `PATCH /api/services/:id/status` com o
  corpo `{ active }` correto.

## 5. Ordem de execução sugerida

1. `contract.prisma` (colunas + policy) → `prisma contract emit` →
   `prisma db migrate` (sem edição manual, sem backfill).
2. `appointment.service.ts` (snapshot completo).
3. `service.service.ts` (`hardDelete`).
4. `service.controller.ts` + `service-permission.guard.ts` (rotas
   unificadas/novas).
5. `seed.ts` (permissões novas) — rodar seed local pra conferir que
   `ADMIN`/`BARBER` recebem as permissões certas.
6. Frontend: rotas, `ServiceActions.tsx`, `ConsultaForm.tsx`.
7. Testes (backend e frontend) atualizados/criados.
8. `tsc` + `vitest run` completos, dos dois lados.
