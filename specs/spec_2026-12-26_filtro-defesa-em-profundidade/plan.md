# Plano técnico: filtro explícito na aplicação (defesa em profundidade)

Referência: `spec.md` nesta mesma pasta. Sem mudança de contrato/migração.

## 1. `api/src/service/service.service.ts`

```diff
-import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
+import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
...
-  findAll(permissions: string[], userId: string) {
-    return withServiceContext(this.prisma, permissions, userId, (tx) =>
-      tx.orm.public.Service.orderBy((s) => s.createdAt.asc()).all(),
-    );
-  }
+  findAll(permissions: string[], userId: string) {
+    return withServiceContext(this.prisma, permissions, userId, async (tx) => {
+      if (permissions.includes('services.readall')) {
+        return tx.orm.public.Service.orderBy((s) => s.createdAt.asc()).all();
+      }
+
+      if (permissions.includes('services.readown')) {
+        const vinculos = await tx.orm.public.BarbershopUser.where({ userId }).all();
+        const barbershopIds = vinculos.map((v) => v.barbershopId);
+        if (barbershopIds.length === 0) {
+          return [];
+        }
+        return tx.orm.public.Service
+          .where((s) => s.barbershopId.in(barbershopIds))
+          .orderBy((s) => s.createdAt.asc())
+          .all();
+      }
+
+      throw new ForbiddenException('Permissão insuficiente.');
+    });
+  }
```

(`BarbershopUser` já é usado via RLS pra esse mesmo critério em
`service_select_own` — aqui só replica o mesmo filtro, explicitamente,
na aplicação. `services.deactivatedAt`/outras colunas continuam vindo
por padrão, sem select explícito, igual hoje.)

## 2. `api/src/appointment/appointment.service.ts`

```diff
-import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
+import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
...
-  findAll(permissions: string[], userId: string) {
-    return withAppointmentContext(this.prisma, permissions, userId, (tx) =>
-      tx.orm.public.Appointment.orderBy((a) => a.startAt.asc()).all(),
-    );
-  }
+  findAll(permissions: string[], userId: string) {
+    return withAppointmentContext(this.prisma, permissions, userId, (tx) => {
+      if (permissions.includes('appointments.read')) {
+        return tx.orm.public.Appointment.orderBy((a) => a.startAt.asc()).all();
+      }
+
+      if (permissions.includes('schedule.read')) {
+        return tx.orm.public.Appointment
+          .where({ barberId: userId })
+          .orderBy((a) => a.startAt.asc())
+          .all();
+      }
+
+      throw new ForbiddenException('Permissão insuficiente.');
+    });
+  }
```

(`barberId: userId` é o mesmo critério de `appointment_select_own`.)

## 3. `api/src/work-schedule/work-schedule.service.ts`

```diff
-import { ForbiddenException, Injectable } from '@nestjs/common';
+import { ForbiddenException, Injectable } from '@nestjs/common';
...
-  findAll(targetUserId: string, permissions: string[], callerUserId: string) {
-    return withWorkScheduleContext(this.prisma, permissions, callerUserId, (tx) =>
-      tx.orm.public.WorkSchedule
-        .where({ userId: targetUserId })
-        .orderBy((w) => w.weekday.asc())
-        .all(),
-    );
-  }
+  findAll(targetUserId: string, permissions: string[], callerUserId: string) {
+    if (!permissions.includes('schedules.readall') && targetUserId !== callerUserId) {
+      throw new ForbiddenException('Permissão insuficiente.');
+    }
+
+    return withWorkScheduleContext(this.prisma, permissions, callerUserId, (tx) =>
+      tx.orm.public.WorkSchedule
+        .where({ userId: targetUserId })
+        .orderBy((w) => w.weekday.asc())
+        .all(),
+    );
+  }
```

```diff
   async update(
     targetUserId: string,
     weekday: Weekday,
     data: UpdateWorkScheduleInput,
     permissions: string[],
     callerUserId: string,
   ) {
+    if (!permissions.includes('schedules.editall') && targetUserId !== callerUserId) {
+      throw new ForbiddenException('Permissão insuficiente.');
+    }
+
     const result = await withWorkScheduleContext(this.prisma, permissions, callerUserId, (tx) =>
```

(`ForbiddenException` já é importado no arquivo, nenhuma mudança de
import necessária aqui.)

## 4. Testes

- `service.service.spec.ts`: novos casos em `findAll` — filtra por
  `barbershopId` vindo de `BarbershopUser` quando só tem
  `services.readown`; retorna `[]` sem consultar `Service` quando o
  barbeiro não tem vínculo com nenhuma barbearia; `ForbiddenException`
  sem nenhuma das duas permissões.
- `appointment.service.spec.ts`: novos casos em `findAll` — filtra por
  `barberId` quando só tem `schedule.read`; `ForbiddenException` sem
  nenhuma das duas.
- `work-schedule.service.spec.ts`: novo caso de `ForbiddenException`
  em `findAll` e `update` quando `targetUserId !== callerUserId` sem
  `schedules.readall`/`editall`.

## 5. Ordem de execução

1. Editar os 3 services.
2. Testes novos.
3. `tsc` + `vitest run` no `api`.
4. Nenhuma migração, nenhuma mudança de contrato — nada pra aplicar em
   banco.
