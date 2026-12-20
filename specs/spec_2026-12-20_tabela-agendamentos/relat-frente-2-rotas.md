# Relatório — Frente 2: Rotas de agendamento

## Fidelidade ao plano

- Novo módulo `api/src/appointment/` criado, registrado em `app.module.ts`.
- `lookup-code.ts`: `generateLookupCode()` gera código alfanumérico de 6 caracteres a partir do alfabeto `23456789ABCDEFGHJKLMNPQRSTUVWXYZ` (sem `0`/`O`/`1`/`I`).
- `with-appointment-context.ts`: `withAppointmentContext(prisma, permissions, userId, fn)` (ambos obrigatórios) seta `app.permissions` e `app.user_id` via `setSessionVar`; `withLookupCode(prisma, code, fn)` seta só `app.lookup_code`. Construído em cima do primitivo compartilhado de `with-permissions.ts`, conforme desenhado na Frente 1.
- `appointment-permission.guard.ts`: `AppointmentPermissionGuard` libera se `request.user.permissions` tiver `schedule.read` OU `appointments.read`; `ForbiddenException` caso contrário (incluindo ausência de `user`).
- `appointment.service.ts`:
  - `create`: valida `startAt < endAt`, existência da barbearia, que `barberId` é um `User` com `role === 'BARBER'`, e que há vínculo `BarbershopUser` entre barbeiro e barbearia — tudo via `BadRequestException`. Gera `lookupCode` e tenta criar, com retry (até 5 tentativas) em caso de colisão (`P2002` no campo `lookupCode`).
  - `findByLookupCode`: usa `withLookupCode`, `select` explícito que exclui `clientName`/`clientPhone`/`clientEmail` — retorna só horário, barbearia e barbeiro, conforme exigido na spec.
  - `findAll`: usa `withAppointmentContext`, sem filtro adicional no `where` — a RLS decide as linhas visíveis.
- `appointment.controller.ts`: `POST /appointments` e `GET /appointments/lookup/:code` públicas (sem guard); `GET /appointments` protegida por `JwtAuthGuard` + `AppointmentPermissionGuard`.
- `appointment.module.ts`: importa `AuthModule` (necessário para o `JwtService` do `JwtAuthGuard`); `PrismaModule` não precisou ser importado por ser `@Global()`.

## Segurança e integridade

- Nenhuma dependência nova instalada.
- A rota de consulta por código nunca expõe dados do cliente — garantido por `select` explícito no Prisma, não por RLS (RLS protege linhas, não colunas).
- A listagem autenticada (`GET /appointments`) não aplica nenhum filtro de `barbershopId`/`barberId` na query — a visibilidade real (agenda própria do barbeiro vs. visão administrativa completa) é inteiramente decidida pelas 3 policies de RLS da Frente 1, que se combinam por OR.
- `AppointmentPermissionGuard` só decide se a rota pode ser chamada; não decide quais linhas aparecem — essa separação evita duplicar a lógica de autorização entre guard e RLS.
- Rotas públicas (`create`, `findByLookupCode`) não recebem `userId`/token — a única variável de sessão setada no caminho anônimo é `app.lookup_code` (ou nenhuma, no caso do `INSERT`, livre por design desde a Frente 1).

## Testes e build

- `api/`: `npx tsc --noEmit` limpo.
- `npm run lint` (oxlint, `--type-aware`) sem apontamentos.
- `npm test` — 77/77 testes passando (58 anteriores + 19 novos: `lookup-code.spec.ts`, `with-appointment-context.spec.ts`, `appointment-permission.guard.spec.ts`, `appointment.service.spec.ts`).
- `npm run build` concluído com sucesso.
- `npm audit --omit=dev` — 0 vulnerabilidades.

## Pendências / fora de escopo desta spec

- Frontend: tela de marcação pelo cliente e conexão da agenda existente (`/barber`) aos dados reais — spec futura.
- Catálogo de serviços e status/cancelamento de agendamento — specs futuras.
- Dívida técnica (registrada no `plan.md`): migrar `audit`, `barbershop` e `user` para funções de contexto próprias por módulo, seguindo o padrão criado aqui (`setSessionVar` + função dedicada por pasta).
