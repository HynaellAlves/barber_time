# Plano técnico — Migrar `BarbershopUser` para FK direta em `User`

## 1. Levantamento do estado atual

`BarbershopUser` é hoje a única ponte entre `User` e `Barbershop`. É usada em:

- **`contract.prisma`**: model com `@@index(unique: [barbershopId, userId])` e `@@rls`
  (6 policies: `barbershop_user_select`, `_select_own`, `_select_public`,
  `_insert`, `_update`, `_delete`).
- **`api/src/user/user.service.ts`**: `create()` cria a linha de vínculo;
  `update()` decide se remove todos os vínculos (`deleteAll`, quando o
  `role` deixa de ser BARBER) ou faz `upsert` de um vínculo novo — é aqui
  que mora o bug (o upsert de um vínculo novo nunca remove o antigo
  quando o barbeiro só troca de barbershop, sem trocar de role);
  `findAll`/`create`/`update`/`deactivate`/`reactivate` sempre devolvem
  `.include('barbershopUsers', (b) => b.select('barbershopId'))` — uma
  lista, usada no frontend sempre como `[0]`.
- **`api/src/appointment/appointment.service.ts`** (`create`): consulta
  separada em `BarbershopUser` só pra confirmar que o barbeiro pertence
  à barbershop informada.
- **`api/src/auth/auth.service.ts`** (`me`): consulta
  `BarbershopUser.where({ userId }).select('barbershopId').all()` e
  devolve como `barbershopLinks` (lista) no `/auth/me`.
- **`api/src/public-booking/public-booking.service.ts`** (`findBarbers`):
  consulta `BarbershopUser` filtrando por `barbershopId` + `role=BARBER`
  + `deactivatedAt: null` do usuário relacionado, pra listar os barbeiros
  de uma barbershop na tela pública de agendamento.
- **Frontend**: `MeContext.tsx` (`barbershopLinks: {barbershopId}[]`),
  `admin/users/UserDetailModal.tsx`, `UserActions.tsx`, `UsersTable.tsx`,
  `admin/users/page.tsx` (todos com `barbershopUsers: {barbershopId}[]`,
  sempre acessado como `[0]`).

Importante, achado nesta análise: **as policies de RLS de `Service` e
`Appointment` (`_own`) já comparam `barberId = current_setting('app.user_id')`
diretamente** — não usam `EXISTS` sobre `BarbershopUser` como o texto do
débito original sugeria. Então a troca de modelo não afeta essas policies;
afeta só as 6 policies da própria `BarbershopUser` (que somem) e os 5
pontos de código acima.

## 2. Mudança no contrato (`contract.prisma`)

- Remover o model `BarbershopUser` por completo (model + suas 6 policies).
- Em `User`: trocar `barbershopUsers BarbershopUser[]` por
  `barbershopId String?` + `barbershop Barbershop? @relation(fields: [barbershopId], references: [id], onDelete: SetNull, onUpdate: Cascade)`.
  - `onDelete: SetNull` (não `Restrict`/`Cascade`): se uma barbershop for
    excluída, o barbeiro fica sem vínculo em vez de travar a exclusão ou
    apagar o usuário — mantém o comportamento mais seguro, a decidir com
    o dono do projeto na Etapa 3 se preferir outro `onDelete`.
  - Sem `@@rls` novo: `User` já não tem RLS hoje: essa leitura não era
    restrita por `BarbershopUser` nenhuma política própria de `User`, e
    o `/auth/me` já lê o `User` inteiro sem contexto de permissão. Não
    há necessidade de criar RLS nova só por causa do campo.
- Em `Barbershop`: trocar `barbershopUsers BarbershopUser[]` por
  `barbers User[]` (relação inversa, não usada em código hoje, mas
  mantém o grafo do contrato coerente).

## 3. Migração de dados

Hoje, nada impede (por falta da constraint certa) que um `userId` tenha
mais de uma linha em `BarbershopUser` com `barbershopId`s diferentes —
exatamente o bug relatado em `DEBITOS.md`. Pra migrar sem perder dado e
sem travar em ambiguidade:

- Antes de escrever o passo de dado, rodar uma query de diagnóstico
  contra o banco (ex.: `SELECT "userId", count(*) FROM "BarbershopUser" GROUP BY "userId" HAVING count(*) > 1`)
  pra confirmar se existe algum usuário com mais de uma linha (prova do
  bug já ter se manifestado em produção). **Decisão do dono do
  projeto**: não aplicar nenhuma regra automática de desempate — se o
  diagnóstico encontrar conflito, reportar exatamente quais
  usuários/barbearias estão envolvidos antes de decidir o que copiar
  pra `User.barbershopId` em cada caso.
- Se não houver conflito (caso esperado, dado que a constraint única já
  é por `(barbershopId, userId)` e o uso real da aplicação sempre trata
  como vínculo único), o passo de dado é direto: copiar o único
  `barbershopId` de cada `userId` pra `User.barbershopId`.
- Depois da cópia, dropar a tabela `BarbershopUser` (e suas constraints/
  policies) na mesma migration.

## 4. Mudanças de backend

- **`user.service.ts`**:
  - `create()`: ao criar o `User`, passar `barbershopId: data.barbershopId`
    direto no `User.create(...)` (quando `role === 'BARBER'`), em vez de
    criar uma `BarbershopUser` separada.
  - `update()`: `temVinculoExistente = user.barbershopId != null` (era
    `user.barbershopUsers.length > 0`); ao mudar de role para não-BARBER,
    `updateFirst({ barbershopId: null })` (era `deleteAll` em
    `BarbershopUser`); ao receber `data.barbershopId`, `updateFirst({ barbershopId: data.barbershopId })`
    direto no `User` (era `upsert` em `BarbershopUser`) — **isso sozinho
    já fecha o bug relatado**, pois não existe mais "vínculo antigo" pra
    esquecer de remover: é um único campo, sobrescrito.
  - Todos os `.include('barbershopUsers', (b) => b.select('barbershopId'))`
    viram só `.select(..., 'barbershopId')` direto no `User`.
- **`appointment.service.ts`** (`create`): já busca `barber` (User) antes
  da checagem de vínculo — trocar a query separada em `BarbershopUser` por
  `barber.barbershopId === data.barbershopId` (comparação em memória,
  sem query extra).
- **`auth.service.ts`** (`me`): trocar `barbershopLinks` (lista, via
  query em `BarbershopUser`) por `barbershopId: user.barbershopId`
  (direto do `User` já carregado, sem query adicional) — **muda o
  formato do payload do `/auth/me`** (de `barbershopLinks: {barbershopId}[]`
  pra `barbershopId: string | null`), a confirmar explicitamente com o
  dono do projeto na Etapa 3, já que é visível pro frontend.
- **`public-booking.service.ts`** (`findBarbers`): trocar a query em
  `BarbershopUser` por
  `User.where({ barbershopId, role: 'BARBER', deactivatedAt: null }).select('id', 'name').all()`
  direto.

## 5. Mudanças de frontend

- **`MeContext.tsx`**: `barbershopLinks: {barbershopId: string}[]` →
  `barbershopId: string | null`.
- **`admin/users/UserDetailModal.tsx`**, **`UserActions.tsx`**,
  **`UsersTable.tsx`**, **`admin/users/page.tsx`**: trocar
  `barbershopUsers: {barbershopId: string}[]` por
  `barbershopId: string | null` e ajustar os usos de `[0]?.barbershopId`/
  `.length > 0` pra acesso direto (`user.barbershopId`).

## 6. Testes a atualizar

`user.service.spec.ts`, `auth.service.spec.ts`, `appointment.service.spec.ts`,
`public-booking.service.spec.ts` (mocks de `BarbershopUser` somem, viram
asserts diretos sobre `User.barbershopId`); `MeContext.test.tsx`,
`BarbershopsContext.test.tsx`, `ShellChrome.test.tsx` (mocks de `me`
trocam `barbershopLinks: []` por `barbershopId: null`); testes de
`UserDetailModal`/`UsersTable` que hoje montam fixtures com
`barbershopUsers: [...]`.

## 7. Ordem de execução sugerida

1. Migration do contrato (schema + dado + drop da tabela antiga).
2. Backend (services + specs), módulo por módulo:
   `user.service.ts` → `appointment.service.ts` → `auth.service.ts` →
   `public-booking.service.ts`.
3. Frontend (contexts → telas de admin/users → specs correspondentes).
4. Rodar suíte completa (`api` e `web`) + `npx tsc --noEmit` nos dois.
