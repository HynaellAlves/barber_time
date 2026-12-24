# Relatório — Catálogo de serviços

## O que foi entregue

- Modelo `Service` (`id`, `barbershopId`, `name`, `durationMinutes`, `price`, `createdAt`, `updatedAt`, `deactivatedAt`), com RLS por ação × escopo (`readall/own`, `createall/own`, `editall/own`), sem DELETE (desativação lógica).
- Seis permissões novas no catálogo: `services.readall/readown/createall/createown/editall/editown`. ADMIN recebe as `*all`, BARBER as `*own`.
- Módulo `api/src/service/` completo: `withServiceContext`, `ServiceService`, `ServicePermissionGuard`, `ServiceController`, `ServiceModule`, auditoria via `AuditService.recordService`.
- `/auth/me` passou a devolver `barbershopLinks` (vínculos do próprio usuário logado), e `BarbershopUser` ganhou uma policy adicional (`barbershop_user_select_own`) liberando a leitura do próprio vínculo independente de permissão — necessário pro barbeiro saber a própria barbershop sem ter `barbershops.read`.
- Tela de gestão de serviços em `web/app/(shell)/services/`, compartilhada entre admin e barbeiro (a API já filtra por RLS); seletor de barbershop no formulário usa `GET /barbershops` pro admin e `barbershopLinks` pro barbeiro.
- Rotas proxy em `web/app/api/services/`.

## Desvios em relação ao plan.md original

- **Validação de existência do `barbershopId`**: o plano original previa um `findUnique` manual (mesmo padrão de `user.service.ts`/`appointment.service.ts`). Em teste manual, descobriu-se que esse `findUnique` rodava fora do contexto RLS (sempre falhava) e que, mesmo movendo pra dentro da transação, a policy de SELECT do `Barbershop` não libera leitura pra quem só tem `services.createown`/`editown` (barbeiro). Resolvido trocando a validação por checagem de FK constraint do Postgres (captura do erro `P2003` convertido em `BadRequestException`) — funciona igual pra admin e barbeiro, sem exigir nenhuma permissão de leitura em `Barbershop`. O mesmo ajuste foi replicado em `user.service.ts` (`create`/`update`), que tinha a mesma checagem redundante.

## Débitos registrados (fora do escopo desta spec)

Ver `DEBITOS.md` na raiz do projeto:
1. `appointment.service.ts` tem três checagens de existência (barbershop, barbeiro+role, vínculo) rodando sem contexto RLS nenhum — provavelmente sempre falham em produção hoje. Duas delas são regra de negócio (role, vínculo N:N), não dá pra resolver só com FK.
2. `BarbershopUser` como tabela de relação N:N provavelmente deveria ser uma coluna direta `barbershopId` em `User`, já que um barbeiro só pertence a uma barbershop por design. Migrar tem raio de impacto grande (appointment, service, user, as policies RLS recém-criadas) — fica pra spec própria.
3. Bug relacionado: em `user.service.ts.update()`, trocar a barbershop de um barbeiro que continua BARBER não remove o vínculo antigo antes de criar o novo (só reseta no `deleteMany` quando o role deixa de ser BARBER).

## Validação (Etapa 5)

**`api/`**: `tsc --noEmit` limpo · `lint` limpo · `test` 99/99 (erros de `AuditService` nos logs são fixtures esperadas do teste) · `build` ok · `npm audit --omit=dev` 0 vulnerabilidades.

**`web/`**: `tsc --noEmit` limpo · `lint` limpo · `test` 69/69 · `build` ok (rota `/services` gerada) · `npm audit --omit=dev` 0 vulnerabilidades.

**Teste manual end-to-end** (API local + DB compartilhado do Render): login admin, criação/edição/desativação/reativação de serviço, rejeição de `barbershopId` inválido (400), criação de barbeiro de teste vinculado a uma barbershop, login como esse barbeiro, confirmação de que ele só vê/cria serviços da própria barbershop (RLS `_own`), e confirmação de que `GET /barbershops` retorna 403 pra ele (validando a necessidade do fallback via `barbershopLinks`). Dados de teste desativados ao final (sem hard delete).

**Migrações aplicadas no banco (Render)**: `20261220164227_add_service`, `20261220201228_barbershop_user_select_own`.

## Pendente

Commit e push ainda não feitos — aguardando autorização explícita do usuário.
