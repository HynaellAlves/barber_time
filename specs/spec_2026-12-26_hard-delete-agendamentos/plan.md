# Plano técnico: Hard delete de agendamentos

Referência: `spec.md` nesta mesma pasta.

## 1. `api/prisma/contract.prisma`

Nova policy `policy_delete` em `Appointment`, espelhando o padrão de
`service_delete_all`/`service_delete_own`, trocando o critério "own"
pelo mesmo usado em `appointment_select_own` (`barberId`, não
`BarbershopUser`):

```prisma
policy_delete appointment_delete_all {
  target = Appointment
  roles = [public]
  using = sql`app_has_permission('appointments.deleteall'::text)`
  @@map("appointment_delete_all")
}

policy_delete appointment_delete_own {
  target = Appointment
  roles = [public]
  using = sql`
(app_has_permission('appointments.deleteown'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))
`
  @@map("appointment_delete_own")
}
```

Rodar `prisma contract emit` depois dessa mudança, antes de gerar a
migração.

## 2. Migração (`prisma migration plan` + edição manual)

Gerar o plano normalmente (`npx prisma migration plan --config
prisma.config.ts`, de dentro de `api/`). O diff estrutural (as duas
policies novas) sai pronto, sem precisar de edição.

**Depois de gerado**, editar o `migration.ts` resultante pra acrescentar
dois passos `rawSql` ao final do array de `operations` (import `rawSql`
já vem na linha renderizada do framework, só usar), recriando as duas
funções manuais documentadas em `api/prisma/manual-functions.sql` —
`app_has_permission` sem mudança de conteúdo (só pra passar a ficar
rastreada) e `app_permissions_for_audit` com o novo caso
`'Appointment:DELETE'`:

```ts
rawSql({
  id: 'recreate.app_has_permission',
  label: 'Recria app_has_permission (rastreada pela primeira vez)',
  operationClass: 'additive',
  target: { id: 'postgres' },
  precheck: [],
  execute: [
    {
      description: 'recria app_has_permission',
      sql: `CREATE OR REPLACE FUNCTION public.app_has_permission(permission text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $function$
  SELECT COALESCE(
    (',' || current_setting('app.permissions', true) || ',') LIKE ('%,' || permission || ',%'),
    false
  );
$function$`,
    },
  ],
  postcheck: [],
}),
rawSql({
  id: 'recreate.app_permissions_for_audit.appointment_delete',
  label: 'Adiciona Appointment:DELETE em app_permissions_for_audit',
  operationClass: 'additive',
  target: { id: 'postgres' },
  precheck: [],
  execute: [
    {
      description: 'recria app_permissions_for_audit com o caso Appointment:DELETE',
      sql: `CREATE OR REPLACE FUNCTION public.app_permissions_for_audit(entity text, action text)
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE entity || ':' || action
    WHEN 'Barbershop:CREATE' THEN ARRAY['barbershops.create']
    WHEN 'Barbershop:EDIT' THEN ARRAY['barbershops.edit']
    WHEN 'Barbershop:DELETE' THEN ARRAY['barbershops.delete']
    WHEN 'Profile:CREATE' THEN ARRAY['profiles.create']
    WHEN 'ProfilePermission:ASSIGN_PERMISSION' THEN ARRAY['profiles.edit']
    WHEN 'ProfilePermission:REVOKE_PERMISSION' THEN ARRAY['profiles.edit']
    WHEN 'User:CREATE' THEN ARRAY['users.create']
    WHEN 'User:EDIT' THEN ARRAY['users.edit']
    WHEN 'User:DEACTIVATE' THEN ARRAY['users.deactivate']
    WHEN 'User:REACTIVATE' THEN ARRAY['users.deactivate']
    WHEN 'Service:CREATE' THEN ARRAY['services.createall', 'services.createown']
    WHEN 'Service:EDIT' THEN ARRAY['services.editall', 'services.editown']
    WHEN 'Service:DEACTIVATE' THEN ARRAY['services.editall', 'services.editown']
    WHEN 'Service:REACTIVATE' THEN ARRAY['services.editall', 'services.editown']
    WHEN 'Service:DELETE' THEN ARRAY['services.deleteall', 'services.deleteown']
    WHEN 'Appointment:DELETE' THEN ARRAY['appointments.deleteall', 'appointments.deleteown']
    WHEN 'WorkSchedule:EDIT' THEN ARRAY['schedules.editall', 'schedules.editown']
    ELSE ARRAY[]::text[]
  END;
$function$`,
    },
  ],
  postcheck: [
    {
      description: 'Appointment:DELETE mapeado',
      sql: `SELECT app_permissions_for_audit('Appointment', 'DELETE') = ARRAY['appointments.deleteall', 'appointments.deleteown'] AS "result"`,
    },
  ],
}),
```

(`CREATE OR REPLACE FUNCTION` é sempre idempotente — rodar de novo
contra um banco que já tem a versão corrigida, como o de produção
nesta sessão, não tem efeito nenhum além de reafirmar a definição.)

Depois de editar, self-emit: `node migrations/app/<pasta
gerada>/migration.ts --config prisma.config.ts`, então aplicar com `npx
prisma db migrate --config prisma.config.ts` (o mesmo comando que o
`buildCommand` do Render já roda).

Atualizar `api/prisma/manual-functions.sql` com o novo caso
`Appointment:DELETE`, pra continuar refletindo o estado real.

## 3. Backend (`api/`)

### 3.1 `src/appointment/appointment.service.ts`

```diff
+  async hardDelete(id: string, permissions: string[], userId: string) {
+    const result = await withAppointmentContext(this.prisma, permissions, userId, (tx) =>
+      tx.orm.public.Appointment.where({ id }).deleteFirst(),
+    );
+    if (!result) {
+      throw new NotFoundException('Agendamento não encontrado.');
+    }
+    return result;
+  }
```

(Import `NotFoundException` de `@nestjs/common`, ao lado de
`BadRequestException` já importado.)

### 3.2 `src/appointment/appointment.module.ts`

```diff
 import { Module } from '@nestjs/common';
 import { AuthModule } from '../auth/auth.module.js';
+import { AuditModule } from '../audit/audit.module.js';
 import { AppointmentController } from './appointment.controller.js';
 import { AppointmentService } from './appointment.service.js';

 @Module({
-  imports: [AuthModule],
+  imports: [AuthModule, AuditModule],
   controllers: [AppointmentController],
   providers: [AppointmentService],
 })
 export class AppointmentModule {}
```

### 3.3 `src/appointment/appointment.controller.ts`

```diff
-import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
+import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
 import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
+import { AuditService } from '../audit/audit.service.js';
 import { AppointmentPermissionGuard } from './appointment-permission.guard.js';
 import { AppointmentService } from './appointment.service.js';

 @Controller('appointments')
 export class AppointmentController {
-  constructor(private readonly appointmentService: AppointmentService) {}
+  constructor(
+    private readonly appointmentService: AppointmentService,
+    private readonly auditService: AuditService,
+  ) {}

   ...

   @Get()
   @UseGuards(JwtAuthGuard, AppointmentPermissionGuard)
   findAll(@Req() req: RequestWithUser) {
     return this.appointmentService.findAll(req.user.permissions, req.user.userId);
   }
+
+  @Delete(':id')
+  @UseGuards(JwtAuthGuard, AppointmentPermissionGuard)
+  async hardDelete(@Param('id') id: string, @Req() req: RequestWithUser) {
+    const result = await this.appointmentService.hardDelete(
+      id,
+      req.user.permissions,
+      req.user.userId,
+    );
+    await this.auditService.recordAppointment(req.user.userId, 'DELETE', result, req.user.permissions);
+    return result;
+  }
 }
```

### 3.4 `src/appointment/appointment-permission.guard.ts`

Generaliza pra decidir por método, mantendo o `GET` exatamente como
hoje (os testes existentes não setam `method`, então `request.method`
fica `undefined` neles — o guard trata qualquer método que não seja
`'DELETE'` como leitura, preservando o comportamento atual):

```diff
 import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

 @Injectable()
 export class AppointmentPermissionGuard implements CanActivate {
   canActivate(context: ExecutionContext): boolean {
     const request = context.switchToHttp().getRequest();
     const permissions: string[] = request.user?.permissions ?? [];

-    if (!permissions.includes('schedule.read') && !permissions.includes('appointments.read')) {
-      throw new ForbiddenException('Permissão insuficiente.');
-    }
+    if (request.method === 'DELETE') {
+      if (
+        !permissions.includes('appointments.deleteall') &&
+        !permissions.includes('appointments.deleteown')
+      ) {
+        throw new ForbiddenException('Permissão insuficiente.');
+      }
+      return true;
+    }
+
+    if (!permissions.includes('schedule.read') && !permissions.includes('appointments.read')) {
+      throw new ForbiddenException('Permissão insuficiente.');
+    }

     return true;
   }
 }
```

### 3.5 `src/audit/audit.service.ts`

```diff
   recordWorkSchedule(
     userId: string,
     action: AuditAction,
     schedule: RecordWithId,
     permissions: string[],
   ) {
     return this.save('WorkSchedule', action, userId, schedule, permissions);
   }
+
+  recordAppointment(
+    userId: string,
+    action: AuditAction,
+    appointment: RecordWithId,
+    permissions: string[],
+  ) {
+    return this.save('Appointment', action, userId, appointment, permissions);
+  }
```

### 3.6 `src/seed.ts`

```diff
   { key: 'services.deleteall', description: 'Excluir permanentemente serviços de qualquer barbearia.' },
   { key: 'services.deleteown', description: 'Excluir permanentemente serviços das próprias barbearias.' },
+  { key: 'appointments.deleteall', description: 'Excluir permanentemente agendamentos de qualquer barbearia.' },
+  { key: 'appointments.deleteown', description: 'Excluir permanentemente os próprios agendamentos.' },
```

```diff
       const barberOwnKeys = [
         'services.readown',
         'services.createown',
         'services.editown',
         'services.deleteown',
+        'appointments.deleteown',
         'schedules.readown',
         'schedules.editown',
       ];
```

(`ADMIN` ganha `appointments.deleteall`/`deleteown` automaticamente
via o loop existente sobre `Permission.all()`.)

## 4. Frontend (`web/`)

### 4.1 `app/api/appointments/[id]/route.ts` (novo)

```ts
import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const token = (await cookies()).get("token")?.value;
  const { id } = await params;

  const res = await fetch(`${API_URL}/appointments/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
```

### 4.2 `app/(shell)/barber/ScheduleView.tsx`

- Importar `useMe` (`@/app/(shell)/contexts/MeContext`), `Trash2` de
  `lucide-react`, `ConfirmModal` (`@/app/components/ConfirmModal`),
  `useToast` (`@/app/components/ToastProvider`).
- Novo helper, ao lado de `capitalize`/`isSameDay`:

```ts
function canDelete(permissions: string[] | undefined) {
  return (
    (permissions?.includes("appointments.deleteall") ||
      permissions?.includes("appointments.deleteown")) ??
    false
  );
}
```

- Dentro do componente: `const me = useMe();`, `const { toast } =
  useToast();`, `const [deletingId, setDeletingId] = useState<string |
  null>(null);`, `const [confirmingId, setConfirmingId] = useState<string
  | null>(null);`, `const canRemove = canDelete(me?.permissions);`.
- Nova função:

```ts
async function hardDeleteAppointment(id: string) {
  setDeletingId(id);
  const res = await apiFetch(`/api/appointments/${id}`, { method: "DELETE" });

  if (!res.ok) {
    toast("Erro ao excluir agendamento.", "error");
    setDeletingId(null);
    return;
  }

  setAppointments((prev) => prev.filter((a) => a.id !== id));
  setConfirmingId(null);
  setDeletingId(null);
  toast("Agendamento excluído com sucesso.", "success");
}
```

  (Remove do estado local em vez de recarregar a lista inteira — já
  disparando o recálculo de `events`/`sortedAppointments`/
  `selectedDayAppointments`/`countsByDay` via os `useMemo`s existentes,
  que dependem de `appointments`/`events`.)

- Fechar o modal do dia automaticamente quando a exclusão (feita de lá)
  for a do último agendamento daquele dia. **Implementado sem
  `useEffect`** (a versão inicialmente cogitada, reagindo a
  `selectedDayAppointments.length === 0`, fecharia incorretamente um
  dia aberto que já nasce vazio — ex.: clicar num dia sem nenhum
  agendamento já mostra "Nenhum agendamento neste dia.", e esse
  `useEffect` fecharia o modal na hora). Em vez disso, a checagem é
  feita dentro do próprio `hardDeleteAppointment`, com base no estado
  de `selectedDayAppointments` **antes** da exclusão (só fecha se o
  item excluído era o único do dia aberto):

```ts
async function hardDeleteAppointment(id: string) {
  setDeletingId(id);
  const res = await apiFetch(`/api/appointments/${id}`, { method: "DELETE" });

  if (!res.ok) {
    toast("Erro ao excluir agendamento.", "error");
    setDeletingId(null);
    return;
  }

  setAppointments((prev) => prev.filter((a) => a.id !== id));
  if (selectedDayAppointments.length === 1 && selectedDayAppointments[0].id === id) {
    setSelectedDay(null);
  }
  setConfirmingId(null);
  setDeletingId(null);
  toast("Agendamento excluído com sucesso.", "success");
}
```

- No card de cada agendamento (o JSX repetido na view de tabela e no
  modal do dia — dois `.map()` com o mesmo layout), adicionar, só
  quando `canRemove`, um botão de lixeira ao lado do conteúdo
  existente:

```tsx
{canRemove && (
  <button
    type="button"
    onClick={() => setConfirmingId(a.id)}
    aria-label="Excluir agendamento"
    title="Excluir agendamento"
    className="cursor-pointer rounded-md p-1.5 text-muted-foreground hover:bg-border-subtle hover:text-red-500"
  >
    <Trash2 size={16} />
  </button>
)}
```

  (Ajustar o `className` do `<div>` pai do card de `flex items-center
  justify-between` pra incluir `gap-2` entre o bloco de texto e o
  botão, se necessário — conferir visualmente ao implementar.)

- Um único `ConfirmModal`, renderizado uma vez fora dos `.map()`
  (condicionado a `confirmingId`), reaproveitado pelos dois lugares:

```tsx
{confirmingId && (
  <ConfirmModal
    title="Excluir agendamento"
    message="Excluir este agendamento permanentemente? Essa ação não pode ser desfeita."
    icon={Trash2}
    loading={deletingId === confirmingId}
    onConfirm={() => hardDeleteAppointment(confirmingId)}
    onClose={() => setConfirmingId(null)}
  />
)}
```

## 5. Testes

- `api/src/appointment/appointment.service.spec.ts`: novo
  `describe('hardDelete')`, cobrindo sucesso (chama
  `withAppointmentContext` + `.deleteFirst()`) e `NotFoundException`
  quando não encontra — mesmo padrão de
  `api/src/service/service.service.spec.ts`'s `describe('hardDelete')`.
- `api/src/appointment/appointment-permission.guard.spec.ts`: novos
  casos — `DELETE` permitido com `appointments.deleteall`, permitido
  com `appointments.deleteown`, bloqueado sem nenhuma das duas; os 4
  testes já existentes continuam cobrindo o `GET` sem alteração.
- `api/src/audit/audit.service.spec.ts`: um teste simples pra
  `recordAppointment`, no mesmo formato de `recordUser`/
  `recordProfile` (`"recordAppointment grava entity Appointment"`).
- `web/app/(shell)/barber/ScheduleView.test.tsx`: novos casos —
  botão de excluir aparece só com permissão (mockar `useMe` com e sem
  `appointments.deleteall`/`deleteown`, igual ao padrão usado em
  `ServiceActions.test.tsx`), clique abre `ConfirmModal`, confirmar
  chama `DELETE /api/appointments/:id` e remove o agendamento da tela
  (tabela e modal do dia).

## 6. Ordem de execução sugerida

1. `contract.prisma` (duas policies novas) → `prisma contract emit`.
2. `prisma migration plan` → editar `migration.ts` (dois `rawSql`) →
   self-emit → `prisma db migrate` (local).
3. `api/prisma/manual-functions.sql` atualizado.
4. `appointment.service.ts`, `appointment.module.ts`,
   `appointment.controller.ts`, `appointment-permission.guard.ts`,
   `audit.service.ts`, `seed.ts`.
5. Rodar seed local, conferir `appointments.deleteall`/`deleteown`
   concedidas certo.
6. Frontend: rota nova, `ScheduleView.tsx`.
7. Testes (backend e frontend).
8. `tsc` + `vitest run` completos, dos dois lados.
