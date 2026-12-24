# Plan: Tela pública de realização de agendamento

Data: 2026-12-24

## Resumo das decisões confirmadas na discussão técnica

- `Barbershop` não tem soft-delete — a listagem pública devolve todas as barbearias cadastradas.
- Barbeiro = `User` com `role = 'BARBER'` e `deactivatedAt = null`, vinculado à barbearia via `BarbershopUser`.
- Serviço = `Service` com `deactivatedAt = null` da barbearia.
- A disponibilidade de horários é **calculada pela própria API** (não exposta como dado bruto pro front), numa única rota que já recebe `date`, `weekday` (calculado no front a partir da `date` escolhida) e `durationMinutes` (soma das durações dos serviços escolhidos no front) e devolve o array final de horários livres.
- Algoritmo de disponibilidade:
  1. Busca `WorkSchedule` do barbeiro pelo `weekday` enviado. Se não existir ou `closed = true` → retorna `[]`.
  2. Busca `slotIntervalMinutes` em `BarbershopUser` (barbershopId + barberId).
  3. Gera candidatos de `startTime` a `endTime` do expediente, em passos de `slotIntervalMinutes`, descartando os que não cabem `durationMinutes` antes do `endTime`.
  4. Busca `Appointment` do `barberId` na `date` enviada (intervalo `startAt`/`endAt` daquele dia).
  5. Remove da lista de candidatos qualquer um cujo intervalo `[candidato, candidato + durationMinutes]` colida com algum intervalo ocupado do passo 4 (comparação de intervalo a intervalo, não soma de horas).
  6. Se `date` for hoje, remove candidatos cujo horário já passou.
  7. Retorna `[{ startAt, endAt }, ...]`.
- RLS: `Barbershop`, `BarbershopUser`, `Service`, `WorkSchedule` e `Appointment` já têm RLS habilitado e nenhuma política hoje permite leitura sem contexto autenticado. **`User` é exceção: não tem RLS habilitado** (proposital, documentado em migration — o `JwtAuthGuard` consulta `User` antes de existir qualquer variável de sessão, então ativar RLS ali quebraria todo login; é a mesma razão pela qual `Permission` também fica fora do RLS). Por isso a consulta de barbeiros (`findBarbers`) não precisa de nenhuma política nova — a tabela já é lida livremente pelo papel da aplicação. Novas políticas de `SELECT` nas demais 5 tabelas (RLS no Postgres combina políticas permissivas da mesma operação por `OR`, então são sempre aditivas — nunca removem acesso que já existia):
  - `Barbershop`, `BarbershopUser`, `WorkSchedule`: incondicionais (`USING (true)`), pois não guardam dado sensível.
  - `Service`: `USING ("deactivatedAt" IS NULL)`, incondicional. Nota: essa política não filtra por barbearia (diferente da política `service_select_own` de um barbeiro logado) — quem recorta por barbearia é a própria query da API (`findServices(barbershopId)`), não o RLS; aceitável porque o dado em si não é sensível.
  - `Appointment`: única com trava extra — `USING (current_setting('app.public_booking', true) = 'true')`, seguindo o mesmo padrão de `app.lookup_code` já usado no fluxo de `/consulta`. Só o backend seta essa variável, nunca o cliente.

## Backend (`api/`)

### Novo módulo `public-booking`

Criado como módulo isolado (não reaproveita `BarbershopController`/`ServiceController`/`UserController`/`AppointmentController` existentes) porque esses controllers aplicam `@UseGuards(JwtAuthGuard, ...)` a nível de classe — misturar rotas públicas neles exigiria reestruturar guards de rotas administrativas já em produção, fora do escopo desta spec.

- `api/src/public-booking/public-booking.module.ts` — declara `PublicBookingController` e `PublicBookingService`, importa `PrismaModule`.
- `api/src/public-booking/public-booking.controller.ts`:
  - `GET /public-booking/barbershops` → `findBarbershops()`
  - `GET /public-booking/barbershops/:id/barbers` → `findBarbers(id)`
  - `GET /public-booking/barbershops/:id/services` → `findServices(id)`
  - `GET /public-booking/barbershops/:id/barbers/:barberId/availability?date=YYYY-MM-DD&weekday=SEG&durationMinutes=N` → `findAvailability(id, barberId, date, weekday, durationMinutes)`
  - Sem `@UseGuards` nenhum — todas as rotas são públicas.
- `api/src/public-booking/public-booking.service.ts`:
  - `findBarbershops()`: `this.prisma.barbershop.findMany({ select: { id: true, name: true } })` — consulta direta, sem transação/variável de sessão (política incondicional).
  - `findBarbers(barbershopId)`: `this.prisma.barbershopUser.findMany({ where: { barbershopId, user: { role: 'BARBER', deactivatedAt: null } }, select: { user: { select: { id: true, name: true } } } })`, mapeado pra `{ id, name }[]`.
  - `findServices(barbershopId)`: `this.prisma.service.findMany({ where: { barbershopId, deactivatedAt: null }, select: { id: true, name: true, durationMinutes: true, price: true } })`.
  - `findAvailability(barbershopId, barberId, date, weekday, durationMinutes)`:
    - Validações: `durationMinutes > 0`; `date` é uma data válida; `weekday` é um valor válido do enum.
    - Busca `workSchedule` (`findUnique({ where: { userId_weekday: { userId: barberId, weekday } } })`); se não existir ou `closed`, retorna `[]`.
    - Busca `barbershopUser` (`findUnique({ where: { barbershopId_userId: { barbershopId, userId: barberId } } })`) pra pegar `slotIntervalMinutes`; se não existir (barbeiro não vinculado a essa barbearia), lança `BadRequestException`.
    - Gera candidatos (passo 3) usando as horas de `startTime`/`endTime` (campos `@db.Time`, tratados como horário do dia, combinados com a `date` recebida pra formar `DateTime`s completos).
    - Busca `appointments` daquele `barberId` com `startAt` dentro do intervalo `[date 00:00, date 23:59:59]`, **dentro de uma transação que seta `app.public_booking = 'true'`** via um novo helper `withPublicBooking` (mesmo padrão de `withLookupCode`), selecionando só `{ startAt: true, endAt: true }`.
    - Filtra candidatos colidentes (passo 5) e passados (passo 6, só se `date` for hoje).
    - Retorna `{ startAt, endAt }[]`.

- `api/src/public-booking/with-public-booking-context.ts`: novo helper, análogo a `withLookupCode`:
  ```ts
  export function withPublicBooking<T>(
    prisma: PrismaService,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return prisma.$transaction(async (tx) => {
      await setSessionVar(tx, 'app.public_booking', 'true');
      return fn(tx);
    });
  }
  ```

- `api/src/app.module.ts`: adiciona `PublicBookingModule` aos `imports`.

### Migração de banco

Nova migration (`npx prisma migrate dev --create-only`, sem alteração de schema — só políticas de RLS, então o SQL é todo escrito à mão):

```sql
CREATE POLICY barbershop_select_public ON "Barbershop" FOR SELECT
  USING (true);

CREATE POLICY barbershop_user_select_public ON "BarbershopUser" FOR SELECT
  USING (true);

CREATE POLICY work_schedule_select_public ON "WorkSchedule" FOR SELECT
  USING (true);

CREATE POLICY service_select_public ON "Service" FOR SELECT
  USING ("deactivatedAt" IS NULL);

CREATE POLICY appointment_select_public_booking ON "Appointment" FOR SELECT
  USING (current_setting('app.public_booking', true) = 'true');
```

Aplicada via `npx prisma migrate deploy` contra o banco do Render, igual ao padrão já usado nas specs anteriores.

## Frontend (`web/`)

- `web/app/agendar/page.tsx`: página pública, mesma identidade visual de `/login` e `/consulta` (fonte `Bricolage_Grotesque`, fundo decorativo com ícones, card central) — mesma duplicação já aceita como débito técnico nas specs anteriores.
- `web/app/agendar/AgendarForm.tsx` (`"use client"`): componente de etapas controladas por `useState`:
  1. **Barbearia**: busca `GET /api/public-booking/barbershops`, lista em botões/seleção.
  2. **Barbeiro**: busca `GET /api/public-booking/barbershops/:id/barbers`.
  3. **Serviços**: busca `GET /api/public-booking/barbershops/:id/services`, multi-seleção (checkbox), soma de `durationMinutes` e `price` calculada no cliente.
  4. **Data e horário**: input de data; ao escolher, calcula o `weekday` (mapeamento `Date.getDay()` → enum `DOM..SAB`) e chama `GET /api/public-booking/barbershops/:id/barbers/:barberId/availability?date=...&weekday=...&durationMinutes=...`; lista os horários livres retornados.
  5. **Dados do cliente**: `InputTexto` pra nome, telefone, e-mail (reaproveitando `web/app/components/Input.tsx`).
  6. **Confirmação**: `POST /api/appointments` (rota já existente) com o payload montado; em caso de sucesso, mostra o `lookupCode` recebido e um link pra `/consulta`.
  - Navegação entre etapas sem `useRouter` (só estado local), com botão "Voltar" entre elas e um link "Voltar para a página inicial" sempre visível, seguindo o padrão de `/consulta`.
- Novas rotas internas de proxy, espelhando `web/app/api/appointments/lookup/[code]/route.ts`:
  - `web/app/api/public-booking/barbershops/route.ts`
  - `web/app/api/public-booking/barbershops/[id]/barbers/route.ts`
  - `web/app/api/public-booking/barbershops/[id]/services/route.ts`
  - `web/app/api/public-booking/barbershops/[id]/barbers/[barberId]/availability/route.ts`
  - Todas seguem o mesmo formato: `fetch` pro backend com `cache: "no-store"`, repassando status e corpo.

## Testes

- `api/src/public-booking/public-booking.service.spec.ts`: mocka `PrismaService`, cobre cada método (barbearias, barbeiros, serviços, disponibilidade com e sem colisão, dia fechado, horário passado quando `date` é hoje, barbeiro sem vínculo com a barbearia).
- `web/app/agendar/AgendarForm.test.tsx`: fluxo completo mockando `fetch` (sucesso em cada etapa, erro genérico, confirmação final mostrando o código).

## Fora de escopo (reafirmado da spec)

- Alteração de `POST /appointments` ou do fluxo de `/consulta`.
- Pagamento, cancelamento, reagendamento.
- Qualquer tela autenticada/admin.
