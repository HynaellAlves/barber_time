# Relatório — Frente 1: Model de agendamento

## Fidelidade ao plano

- Model `Appointment` criado em `api/prisma/schema.prisma`, com `barbershopId`/`barberId` guardados diretamente na tabela (não só via `BarbershopUser`), `startAt`/`endAt`, `clientName`/`clientPhone`/`clientEmail`, `lookupCode` único. Sem campo de serviço e sem campo de status, conforme a spec.
- Relações inversas adicionadas em `User` (`appointments`) e `Barbershop` (`appointments`).
- Nova permissão `appointments.read` adicionada ao catálogo (`api/src/seed.ts`) — não é `home.*`, então o `ADMIN` já recebe ela automaticamente pelo loop de auto-grant existente, sem mudança adicional no seed.
- Migration `20261220134341_add_appointment` criada e aplicada, incluindo:
  - `CREATE TABLE` + índice único de `lookupCode` + foreign keys (gerados pelo Prisma).
  - RLS habilitada na tabela, com `appointment_insert` (livre, `WITH CHECK (true)`) e três policies de `SELECT` independentes: `appointment_select_by_code` (por `app.lookup_code`), `appointment_select_own` (`schedule.read` + `barberId` = `app.user_id`) e `appointment_select_all` (`appointments.read`, sem filtro).
  - Sem policy de `UPDATE`/`DELETE` nesta frente, conforme decidido (fora de escopo).
- `api/src/prisma/with-permissions.ts` ganhou o primitivo `setSessionVar` (valida e seta qualquer variável de sessão via `SET LOCAL`), usado agora internamente por `withPermissions`. O comportamento e a assinatura de `withPermissions` não mudaram — os 8 call-sites existentes (`audit.service.ts`, `barbershop.service.ts`, `user.service.ts`) não foram tocados.
- Nenhum arquivo de rota/módulo de agendamento foi criado nesta frente (fica para a Frente 2), por decisão explícita durante a execução.

## Decisões de design discutidas e registradas no plano

- O código de localização (`lookupCode`) é gerado pela rota (Frente 2), não pelo banco — esta frente só garante a coluna única.
- `app.user_id` é uma variável de sessão nova, setada pelo mesmo mecanismo de `app.permissions`, carregando só a identidade do usuário logado (nunca o token JWT em si, que já foi verificado e decodificado antes pelo `JwtAuthGuard`).
- A função específica do módulo de agendamento (`withAppointmentContext`, que vai exigir `permissions` e `userId` juntos) fica para a Frente 2, construída em cima do primitivo `setSessionVar`.
- Dívida técnica registrada no `plan.md`: migrar os módulos existentes (`audit`, `barbershop`, `user`) para funções de contexto próprias, seguindo o mesmo padrão — fora do escopo desta spec.

## Segurança e integridade

- Nenhuma dependência nova instalada.
- RLS segue o padrão já estabelecido no projeto (`app_has_permission`, lido de `app.permissions`); a tabela não fica desprotegida em nenhum momento após a migration.
- O `INSERT` livre é intencional (fluxo público de agendamento avulso) — validações de negócio (conflito de horário etc.) ficam explicitamente a cargo da rota, não da RLS.
- `setSessionVar` valida o valor antes de interpolar no SQL (mesma mitigação de injeção que já existia para `app.permissions`, agora generalizada).

## Testes e build

- `api/`: `npx tsc --noEmit` limpo; `npm run lint` (oxlint) sem apontamentos; `npm test` — 58/58 testes passando; `npm run build` concluído com sucesso; `npm audit --omit=dev` — 0 vulnerabilidades.
- Migration aplicada e verificada localmente via `prisma migrate dev`.

## Nota à parte (não bloqueante)

Durante a verificação, um cache do Vite desatualizado (`api/node_modules/.vite`) causou falhas espúrias (`Cannot read properties of undefined (reading 'config')`) em 11 dos 12 arquivos de teste, sem relação com o código desta frente. Resolvido limpando o cache (`rm -rf node_modules/.vite`); após isso, os 58 testes passaram normalmente.

## Pendências

- Frente 2 (rotas): criação, consulta por código e listagem para o barbeiro — ainda não iniciada.
