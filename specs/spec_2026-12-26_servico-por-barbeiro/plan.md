# Plano técnico: Serviço vinculado ao barbeiro

Referência: `spec.md` nesta mesma pasta.

## 1. `api/prisma/contract.prisma` — Migração A (aditiva)

```diff
   model Service {
     id                  String                           @id(map: "Service_pkey") @onCreate(uuid(7))
     barbershopId        String
+    barberId            String?
     name                String
     durationMinutes     Int
     price               Decimal(precision: 10, scale: 2)
     createdAt           DateTime(storage: timestamp)     @default(now())
     updatedAt           DateTime(storage: timestamp) @onCreate(now()) @onUpdate(now())
     deactivatedAt       DateTime(storage: timestamp)?
     appointmentServices AppointmentService[]
     barbershop          Barbershop                       @relation(fields: [barbershopId], references: [id], onDelete: Cascade, onUpdate: Cascade, map: "Service_barbershopId_fkey", index: false)
+    barber              User?                            @relation(fields: [barberId], references: [id], onDelete: Restrict, onUpdate: Cascade, map: "Service_barberId_fkey", index: false)

     @@rls
   }
```

(`User` já é alvo de FK em `Appointment.barberId`, então o relationName
auto-gerado por padrão pode colidir — conferir ao emitir o contrato se
precisa de `@relation("ServiceBarber", ...)` explícito nos dois lados;
só decidir isso na hora, vendo o erro real se houver.)

`npx prisma contract emit` → `npx prisma migration plan` → aplicar
(pede autorização, é banco de produção).

## 2. Script avulso de migração de dados (fora do sistema de migração)

Novo arquivo `api/scripts/2026-12-26-migrate-service-to-barber.ts`,
rodado uma única vez contra produção (documentado como one-off, não
reutilizável — mesma categoria de scripts de manutenção já citados em
`DEBITOS.md`/`manual-functions.sql`). Lógica:

```ts
// Pra cada Service, busca os BarbershopUser da sua barbershopId.
// Atualiza a própria linha com o barberId do primeiro vínculo; insere
// uma cópia (nome/duração/preço/deactivatedAt iguais) pra cada vínculo
// adicional. Serviço de barbearia sem nenhum barbeiro vinculado fica
// sem barberId (órfão) — logar esses casos pro dono decidir depois.
```

Rodar com `node --experimental-strip-types` ou via `tsx`, mesma forma
que os scripts avulsos já usados nesta sessão pra diagnosticar o banco
diretamente. Pedir autorização antes de rodar (escreve em produção).

## 3. `api/prisma/contract.prisma` — Migração B (remove a coluna velha, ajusta RLS)

```diff
   model Service {
     id                  String                           @id(map: "Service_pkey") @onCreate(uuid(7))
-    barbershopId        String
-    barberId            String?
+    barberId            String
     name                String
     ...
-    barbershop          Barbershop                       @relation(...)
-    barber              User?                            @relation(...)
+    barber              User                             @relation(..., onDelete: Restrict, ...)

     @@rls
   }
```

```diff
-  policy_insert service_insert_own {
-    ...
-    withCheck = sql`
-  (app_has_permission('services.createown'::text) AND (EXISTS ( SELECT 1
-     FROM "BarbershopUser" bu
-    WHERE ((bu."barbershopId" = "Service"."barbershopId") AND (bu."userId" = current_setting('app.user_id'::text, true))))))
-  `
-  }
+  policy_insert service_insert_own {
+    ...
+    withCheck = sql`
+  (app_has_permission('services.createown'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))
+  `
+  }
```

(mesma troca nas 4 policies `service_select_own`/`service_insert_own`/
`service_update_own`/`service_delete_own` — todas trocam o `EXISTS`
contra `BarbershopUser` pela comparação direta de `barberId`, igual ao
padrão já usado em `appointment_select_own`/`appointment_delete_own`.)

Gerar e aplicar essa segunda migração só depois que o script da seção 2
já rodou e confirmou (via query) que nenhum `Service` ficou com
`barberId` nulo (ou que os órfãos foram tratados manualmente).

## 4. Backend (`api/`)

### 4.1 `src/service/service.service.ts`

```diff
 interface CreateServiceInput {
-  barbershopId: string;
+  barberId: string;
   name: string;
   durationMinutes: number;
   price: number;
 }
```

```diff
   findAll(permissions: string[], userId: string) {
-    return withServiceContext(this.prisma, permissions, userId, async (tx) => {
+    return withServiceContext(this.prisma, permissions, userId, (tx) => {
       if (permissions.includes('services.readall')) {
         return tx.orm.public.Service.orderBy((s) => s.createdAt.asc()).all();
       }

       if (permissions.includes('services.readown')) {
-        const vinculos = await tx.orm.public.BarbershopUser.where({ userId }).all();
-        const barbershopIds = vinculos.map((v) => v.barbershopId);
-        if (barbershopIds.length === 0) {
-          return [];
-        }
-        return tx.orm.public.Service
-          .where((s) => s.barbershopId.in(barbershopIds))
-          .orderBy((s) => s.createdAt.asc())
-          .all();
+        return tx.orm.public.Service
+          .where({ barberId: userId })
+          .orderBy((s) => s.createdAt.asc())
+          .all();
       }

       throw new ForbiddenException('Permissão insuficiente.');
     });
   }
```

(simplifica — já não precisa mais de `BarbershopUser`, nem de `async`
no callback, já que não há mais `await` dentro dele.)

### 4.2 `src/appointment/appointment.service.ts`

```diff
     const services = await withPublicBooking(this.prisma, (tx) =>
       tx.orm.public.Service
-        .where({ barbershopId: data.barbershopId, deactivatedAt: null })
+        .where({ barberId: data.barberId, deactivatedAt: null })
         .where((s) => s.id.in(data.serviceIds))
         .all(),
     );
```

### 4.3 `src/public-booking/public-booking.service.ts`

```diff
-  findServices(barbershopId: string) {
+  findServices(barberId: string) {
     return withPublicBooking(this.prisma, (tx) =>
-      tx.orm.public.Service.where({ barbershopId, deactivatedAt: null })
+      tx.orm.public.Service.where({ barberId, deactivatedAt: null })
         .select('id', 'name', 'durationMinutes', 'price')
         .all(),
     );
   }
```

### 4.4 `src/public-booking/public-booking.controller.ts`

```diff
-  @Get('barbershops/:id/services')
-  findServices(@Param('id') id: string) {
-    return this.publicBookingService.findServices(id);
+  @Get('barbers/:barberId/services')
+  findServices(@Param('barberId') barberId: string) {
+    return this.publicBookingService.findServices(barberId);
   }
```

### 4.5 `src/seed.ts`

```diff
-  { key: 'services.readown', description: 'Ver os serviços das próprias barbearias.' },
+  { key: 'services.readown', description: 'Ver os próprios serviços.' },
-  { key: 'services.createown', description: 'Criar serviços nas próprias barbearias.' },
+  { key: 'services.createown', description: 'Criar os próprios serviços.' },
-  { key: 'services.editown', description: 'Editar/desativar/reativar serviços das próprias barbearias.' },
+  { key: 'services.editown', description: 'Editar/desativar/reativar os próprios serviços.' },
-  { key: 'services.deleteown', description: 'Excluir permanentemente serviços das próprias barbearias.' },
+  { key: 'services.deleteown', description: 'Excluir permanentemente os próprios serviços.' },
```

### 4.6 `src/auth/auth.service.ts`

```diff
     return {
+      userId: user.id,
       name: user.name,
       email: user.credential?.email,
       role: user.role,
       permissions,
       barbershopLinks,
     };
```

(`auth.service.spec.ts` ganha a asserção de `userId` no objeto
devolvido pelo teste já existente de `me`.)

## 5. Frontend (`web/`)

### 5.1 `app/api/public-booking/barbers/[barberId]/services/route.ts` (novo, substitui o de `barbershops/[id]/services`)

```ts
const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ barberId: string }> },
) {
  const { barberId } = await params;

  const res = await fetch(`${API_URL}/public-booking/barbers/${barberId}/services`, {
    cache: "no-store",
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
```

Remover `app/api/public-booking/barbershops/[id]/services/route.ts`.

### 5.2 `app/agendar/AgendarForm.tsx`

```diff
   async function confirmarBarbershop() {
     if (!barbershopId) return;
     setErro("");
     setEtapa(2);
     setLoading(true);
     try {
-      const [resBarbers, resServices] = await Promise.all([
-        fetch(`/api/public-booking/barbershops/${barbershopId}/barbers`),
-        fetch(`/api/public-booking/barbershops/${barbershopId}/services`),
-      ]);
+      const resBarbers = await fetch(`/api/public-booking/barbershops/${barbershopId}/barbers`);
       setBarbers((await resBarbers.json()) ?? []);
-      setServices((await resServices.json()) ?? []);
     } catch {
       setErro("Erro ao carregar barbeiros e serviços. Tente novamente.");
     } finally {
       setLoading(false);
     }
   }

-  function confirmarBarber() {
+  async function confirmarBarber() {
     if (!barberId) return;
-    setEtapa(3);
+    setErro("");
+    setEtapa(3);
+    setLoading(true);
+    try {
+      const resServices = await fetch(`/api/public-booking/barbers/${barberId}/services`);
+      setServices((await resServices.json()) ?? []);
+    } catch {
+      setErro("Erro ao carregar serviços. Tente novamente.");
+    } finally {
+      setLoading(false);
+    }
   }
```

(o botão "Continuar" da etapa 2 já chama `confirmarBarber` — só
precisa aceitar ser `async`/`onClick={confirmarBarber}` continua
funcionando igual, React aceita handler async.)

## 6. `app/(shell)/services/page.tsx`

```diff
-type Barbershop = {
+type Barber = {
   id: string;
   name: string;
 };

 type Service = {
   id: string;
-  barbershopId: string;
+  barberId: string;
   name: string;
   durationMinutes: number;
   price: string;
   deactivatedAt: string | null;
 };

 async function loadContext() {
   ...
-  const canSeeAllBarbershops = me.permissions.includes("barbershops.read");
+  const canSeeAllBarbers = me.permissions.includes("users.read");

-  const [resServices, resBarbershops] = await Promise.all([
+  const [resServices, resUsers] = await Promise.all([
     fetch(`${API_URL}/services`, { ... }),
-    canSeeAllBarbershops
-      ? fetch(`${API_URL}/barbershops`, { ... })
+    canSeeAllBarbers
+      ? fetch(`${API_URL}/users`, { ... })
       : Promise.resolve(null),
   ]);

   const services: Service[] = resServices.ok ? await resServices.json() : [];
-  const barbershops: Barbershop[] = resBarbershops?.ok ? await resBarbershops.json() : [];
-  const ownBarbershopIds = me.barbershopLinks.map((l) => l.barbershopId);
+  const users: { id: string; name: string; role: string }[] = resUsers?.ok
+    ? await resUsers.json()
+    : [];
+  const barbers: Barber[] = users.filter((u) => u.role === "BARBER");

-  return { services, barbershops, ownBarbershopIds };
+  return { services, barbers, ownBarberId: me.userId };
 }
```

(confirmado: `/auth/me` hoje **não** devolve `userId`/`id` nenhum —
`AuthService.me()` retorna só `{ name, email, role, permissions,
barbershopLinks }`. Precisa de um pequeno ajuste em
`src/auth/auth.service.ts` pra incluir `userId` no retorno — o valor já
está disponível ali dentro (`userId` é parâmetro do método), só falta
devolver no corpo. Isso é só pro consumo server-side em `page.tsx`
(`loadContext()` já chama `/auth/me`); não precisa mexer no tipo `Me`
do client (`MeContext.tsx`), já que nenhum componente client-side desta
feature precisa do próprio `userId`.)

`NewServiceButton`/`ServicesPanel` passam `barbers`/`ownBarberId` em
vez de `barbershops`/`ownBarbershopIds`.

## 7. `app/(shell)/services/NewServiceModal.tsx`

```diff
-export default function NewServiceModal({
-  barbershops,
-  ownBarbershopIds,
-}: {
-  barbershops: Barbershop[];
-  ownBarbershopIds: string[];
-}) {
+export default function NewServiceModal({
+  barbers,
+  ownBarberId,
+}: {
+  barbers: Barber[];
+  ownBarberId: string;
+}) {
   ...
-  const hasFullList = barbershops.length > 0;
-  const singleOwnBarbershopId = !hasFullList && ownBarbershopIds.length === 1
-    ? ownBarbershopIds[0]
-    : "";
+  const hasFullList = barbers.length > 0;
```

```diff
   const [name, setName] = useState("");
   const [durationMinutes, setDurationMinutes] = useState("");
   const [price, setPrice] = useState("");
-  const [barbershopId, setBarbershopId] = useState(singleOwnBarbershopId);
+  const [barberId, setBarberId] = useState(hasFullList ? "" : ownBarberId);
```

```diff
     const res = await apiFetch("/api/services", {
       method: "POST",
       headers: { "Content-Type": "application/json" },
       body: JSON.stringify({
-        barbershopId,
+        barberId,
         name,
         durationMinutes: Number(durationMinutes),
         price: Number(price),
       }),
     });
```

(seletor "Barbearia" vira "Barbeiro"; só aparece quando `hasFullList`
— ou seja, só pra quem tem `users.read` e enxerga a lista completa de
barbeiros; quem só tem `services.createown` nunca vê seletor, `barberId`
já vem fixo como o próprio `ownBarberId`.)

## 8. `app/(shell)/services/ServicesTable.tsx`

```diff
-type Barbershop = {
+type Barber = {
   id: string;
   name: string;
 };

 type Service = {
   id: string;
-  barbershopId: string;
+  barberId: string;
   ...
 };

 export default function ServicesTable({
   services,
-  barbershops,
+  barbers,
 }: {
   services: Service[];
-  barbershops: Barbershop[];
+  barbers: Barber[];
 }) {
   ...
-  function barbershopName(s: Service) {
-    return barbershops.find((b) => b.id === s.barbershopId)?.name ?? "—";
+  function barberName(s: Service) {
+    return barbers.find((b) => b.id === s.barberId)?.name ?? "—";
   }

-  <Table headers={["Nome", "Barbearia", "Duração", "Preço"]}>
+  <Table headers={["Nome", "Barbeiro", "Duração", "Preço"]}>
```

(cabeçalho da coluna e todo uso de `barbershopName` trocam pra
`barberName`, inclusive no `DetailModal`.)

## 9. Testes

- `api/src/service/service.service.spec.ts`: `create` passa `barberId`;
  `findAll` com `services.readown` filtra direto por `barberId`, sem
  mock de `BarbershopUser`.
- `api/src/appointment/appointment.service.spec.ts`: mock de
  `Service.where` passa a esperar `{ barberId, deactivatedAt: null }`.
- `api/src/public-booking/public-booking.service.spec.ts`: `findServices`
  chamado com `barberId`, `Service.where` espera `{ barberId,
  deactivatedAt: null }`.
- `web/app/agendar/AgendarForm.test.tsx`: mock de fetch simplifica (não
  precisa mais disparar barbers+services juntos); o teste "mostra o
  overlay de carregamento em bloco ao buscar barbeiros e servicos"
  (linha ~115) deixa de fazer sentido como está — vira dois testes
  separados (overlay ao buscar barbeiros na etapa 1→2, overlay ao
  buscar serviços na etapa 2→3).

## 10. Ordem de execução

1. Migração A (aditiva) → aplicar (autorização).
2. Rodar o script avulso da seção 2 (autorização) → conferir
   `barberId` preenchido em todo `Service`.
3. Migração B (remove coluna velha, ajusta RLS) → aplicar (autorização).
4. Backend: service/appointment/public-booking/seed.
5. Rodar seed (autorização — grava descrição de permissão).
6. Frontend: rotas, `AgendarForm`, `page.tsx`, `NewServiceModal`,
   `ServicesTable`.
7. Testes (backend e frontend).
8. `tsc` + `vitest run` completos, dos dois lados.

## Status: concluído (2026-12-26)

Todas as etapas acima executadas, nessa ordem, com autorização explícita
antes de cada escrita em produção (Migração A, script de dados, Migração
B, seed). Dois desvios em relação ao desenho original:

- A FK `Service.barberId` → `User` foi discutida (cogitou-se remover por
  causa do hard-delete de `Service`), mas se confirmou que `onDelete:
  Restrict` nunca bloqueia o delete do lado que aponta (`Service`), só o
  delete do lado referenciado (`User`) — e hoje não existe hard-delete de
  `User`/barbeiro no sistema. A FK foi mantida como no desenho original.
- O script de dados (`api/scripts/2026-12-26-migrate-service-to-barber.ts`)
  foi apagado depois de rodar com sucesso: é um script de uma execução só
  e ficaria com os tipos desatualizados assim que a Migração B mudasse o
  contrato (removeu `barbershopId` de `Service`).

Resultado em produção: 19 `Service` (14 originais + 5 duplicados em
barbearias com 2 barbeiros), todos com `barberId` preenchido, sem
`barbershopId`. Testes: 147/147 (api), 120/120 (web). `tsc` limpo nos
dois lados.
