# Plano técnico — Separar código e nome no `Profile`

## 1. Schema (`api/prisma/contract.prisma`)

No `model Profile`:

```prisma
model Profile {
  id                 String                        @id(map: "Profile_pkey") @onCreate(uuid(7))
  code               String
  name               String
  description        String
  createdAt          DateTime(storage: timestamp)  @default(now())
  deactivatedAt      DateTime(storage: timestamp)?
  profilePermissions ProfilePermission[]

  @@index([code], map: "Profile_code_key", unique: true)
}
```

- `role` → `code` (mesmo tipo, mesma unicidade).
- `name` é campo novo, obrigatório, sem unicidade.
- O `map:` do índice único também é renomeado (`Profile_role_key` → `Profile_code_key`), acompanhando o rename da coluna.

Rodar `npx prisma contract emit --config prisma.config.ts` (de dentro de `api/`) depois dessa edição, antes de gerar a migração.

## 2. Migração (`prisma migration plan` + edição manual)

Gerar o plano informando os dois subjects que, sem isso, o planner trataria como destrutivos:

```
npx prisma migration plan --config prisma.config.ts --name profile_code_e_nome --rename Profile.role:Profile.code --backfill Profile.name
```

- `--rename Profile.role:Profile.code` evita que o planner veja isso como "dropar `role` e criar `code` do zero" (perderia os valores `ADMIN`/`BARBER` já gravados).
- `--backfill Profile.name` faz o planner escrever o fluxo correto pra um campo novo obrigatório numa tabela com linhas: adicionar a coluna como opcional, preencher via um passo de dado (`check`/`run`, como `placeholder(...)`), depois tornar obrigatória — em vez de só colocar um valor genérico (`''`) nas duas linhas existentes, que não é o que queremos aqui (queremos "Administrador"/"Barbeiro" de verdade).

Depois de gerado, editar o `migration.ts` resultante: trocar o(s) `placeholder(...)` do passo de dado por uma query/`rawSql` que preenche `name` a partir do `code` já existente:

```sql
UPDATE "public"."Profile" SET "name" = CASE "code"
  WHEN 'ADMIN' THEN 'Administrador'
  WHEN 'BARBER' THEN 'Barbeiro'
  ELSE "code"
END
```

(o `ELSE "code"` é só uma rede de segurança caso exista algum profile com `code` fora de `ADMIN`/`BARBER` no banco no momento da migração — não deveria haver nenhum, mas evita que a migração falhe por uma linha sem valor mapeado).

Depois de editar, self-emit: `node migrations/app/<pasta gerada>/migration.ts --config prisma.config.ts`, então aplicar com `npx prisma db migrate --config prisma.config.ts` (mesmo comando que o `buildCommand` do Render já roda, contra o mesmo banco usado pelo `seed.ts`).

## 3. Backend (`api/src`)

- **`seed.ts`**:
  - `PROFILE_CATALOG` ganha `name`: `{ code: 'ADMIN', name: 'Administrador', description: 'Administrador do sistema.' }` / `{ code: 'BARBER', name: 'Barbeiro', description: 'Barbeiro.' }`.
  - `tx.orm.public.Profile.upsert({ ..., conflictOn: ['role'] })` → `conflictOn: ['code']`.
  - `tx.orm.public.Profile.where({ role: 'ADMIN' }).firstOrThrow()` → `where({ code: 'ADMIN' })`.
  - `profile.role` (passado pra `assignHomePermission`) → `profile.code`.
  - `profiles.find((p) => p.role === 'BARBER')` → `p.code === 'BARBER'`.
- **`auth/jwt-auth.guard.ts`**: `Profile.where({ role: payload.role })` → `Profile.where({ code: payload.role })`. `payload.role` continua sendo o `User.role` (não muda), só o nome do campo do lado do `Profile` muda.
- **`user/user.service.ts`**: `Profile.where({ role: data.role }).first()` → `Profile.where({ code: data.role })`.
- `assign-home-permission.ts` não precisa mudar — recebe um `role: string` genérico (o valor em si continua sendo `ADMIN`/`BARBER`, só passa a vir de `profile.code` em vez de `profile.role` em quem chama).

## 4. Front-end (`web/app`)

### Tela de Perfis

- **`app/(shell)/admin/profiles/page.tsx`**: tipo `Perfil` ganha `code: string; name: string;` (troca `role` por esses dois).
- **`app/(shell)/admin/profiles/ProfilesTable.tsx`**: tipo `Perfil` idem. Coluna "Perfil" passa a exibir `profile.name` como texto principal; `profile.code` some da tabela (fica só dentro do modal de detalhe, como hoje mostra `profile.role`).
- **`app/(shell)/admin/profiles/ProfileDetailModal.tsx`**: tipo `Perfil` idem. No modo de exibição, o `Modal.Secao label="Perfil"` passa a mostrar `profile.name`; adiciona um `Modal.Secao` extra pro código técnico (`profile.code`), já que ele continua existindo e sendo relevante pra quem administra (ex. pra saber o valor usado em `User.role`).

### Tela de Usuários (consome o catálogo de profiles pro dropdown de cargo)

- **`app/(shell)/admin/users/page.tsx`**: tipo `Profile` (`role: string; description: string; ...`) → `code: string; name: string; description: string;`.
- **`app/(shell)/admin/users/UsersTable.tsx`**: mesmo tipo `Profile` local, mesma troca (é só repassado pro modal, não exibido diretamente na tabela).
- **`app/(shell)/admin/users/NewUserModal.tsx`**: `opcoes={profiles.map((p) => ({ value: p.role, label: p.description }))}` → `{ value: p.code, label: p.name }`. O `value` precisa continuar sendo o código técnico (é o que vira `User.role` ao criar o usuário); o `label` passa a usar o nome amigável em vez da descrição verbosa, que é justamente a distinção que você pediu (descrição é só pra explicar, não pra exibir em UI compacta como um dropdown).
- **`app/(shell)/admin/users/UserDetailModal.tsx`**: mesma troca nos dois pontos (`p.role === user.role` → `p.code === user.role`, e o `.map` do dropdown de troca de cargo).

## 5. Testes

- Varredura confirmou: nenhum teste (API ou front) faz asserção sobre o shape exato do filtro passado a `Profile.where(...)` (`jwt-auth.guard.spec.ts`, `user.service.spec.ts` usam mocks genéricos que não checam os argumentos) — não deveria quebrar nada por causa da renomeação em si.
- Não existe hoje teste cobrindo `ProfilesTable`/`ProfileDetailModal`/`NewUserModal`/`UserDetailModal` que precise ser ajustado por esse campo (confirmar ao rodar a suíte; se algum teste existente usar fixture com `role`/`description` de profile, ajustar pontualmente).
- Rodar a suíte completa de `api/` e `web/` ao final.

## Fora do escopo (reafirmado)

- `User.role` não muda.
- As checagens literais de `role` em `appointment.service.ts`, `public-booking.service.ts`, `user.service.ts` (sobre `User.role`) continuam como estão — `DEBITOS.md` já documenta isso.
- Nenhuma mudança em `assign-home-permission.ts` além de quem chama passar `profile.code` em vez de `profile.role`.
