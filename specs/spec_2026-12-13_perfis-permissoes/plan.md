# Plano técnico — Permissões por perfil e tela de administração

Data: 2026-12-13

## 1. Schema (`api/prisma/schema.prisma`)

```prisma
model Perfil {
  id          String    @id @default(cuid())
  role        Role      @unique
  descricao   String
  createdAt   DateTime  @default(now())
  desactiveAt DateTime?

  permissoes PerfilPermissao[]
}

model PerfilPermissao {
  id          String    @id @default(cuid())
  perfilId    String
  permissaoId String
  createdAt   DateTime  @default(now())
  deletedAt   DateTime?

  perfil    Perfil    @relation(fields: [perfilId], references: [id])
  permissao Permissao @relation(fields: [permissaoId], references: [id])

  @@unique([perfilId, permissaoId])
}
```

- `Permissao.usuarios UsuarioPermissao[]` vira `Permissao.perfis PerfilPermissao[]`.
- Modelo `UsuarioPermissao` é removido do schema (migration dropa a tabela).
- `User.role` permanece inalterado; `User.permissoes UsuarioPermissao[]` é removido (sem relação nova com `Perfil`).

## 2. Seed (`api/src/seed.ts`)

- Adicionar `{ chave: 'perfis.ler', ... }` e `{ chave: 'perfis.editar', ... }` ao `CATALOGO_PERMISSOES`.
- Criar (upsert por `role`) os perfis `ADMIN` ("Administrador do sistema") e `BARBEIRO` ("Barbeiro").
- Substituir o bloco atual (que concede todas as permissões ao **usuário** admin) por: conceder todas as permissões do catálogo ao **perfil** `ADMIN`.
- Perfil `BARBEIRO`: nenhuma permissão concedida (idêntico à regra anterior, agora no nível de perfil).
- Remover toda lógica de `usuarioPermissao` do seed.

## 3. `JwtAuthGuard` (`api/src/auth/jwt-auth.guard.ts`)

```ts
const perfil = await this.prisma.perfil.findUnique({
  where: { role: payload.role },
  include: { permissoes: { where: { deletedAt: null }, include: { permissao: true } } },
});

const permissoes = perfil && !perfil.desactiveAt
  ? perfil.permissoes.map((p) => p.permissao.chave)
  : [];

request.user = { ...payload, permissoes };
```

(Mantém a mesma quantidade de consultas por request: sessão + perfil com permissões, uma única query com `include`.)

## 4. Novo módulo `api/src/perfil/`

- `perfil.service.ts`:
  - `findAll()`: lista perfis com suas permissões (`include: { permissoes: { where: { deletedAt: null }, include: { permissao: true } } }`).
  - `atribuir(perfilId, permissaoId)`: `upsert` em `PerfilPermissao` (cria ou limpa `deletedAt` se já existia revogada).
  - `revogar(perfilId, permissaoId)`: `update` setando `deletedAt = new Date()`.
- `perfil-permissao.guard.ts`: mesmo padrão dos outros guards — `GET` → `perfis.ler`, `POST`/`DELETE` → `perfis.editar`.
- `perfil.controller.ts`:
  - `GET /perfis` — lista perfis + permissões (e também pode devolver o catálogo completo de `Permissao`, para a tela montar os toggles).
  - `POST /perfis/:id/permissoes` — body `{ permissaoId }`, atribui.
  - `DELETE /perfis/:id/permissoes/:permissaoId` — revoga (soft).
- `perfil.module.ts`: segue o padrão de `UserModule`/`BarbeariaModule`.
- Registrar `PerfilModule` em `app.module.ts`.
- Adicionar rota auxiliar `GET /permissoes` (catálogo completo) — ou embutir o catálogo na resposta de `GET /perfis` para evitar uma rota extra. **Decisão**: embutir no `GET /perfis` (retornar `{ perfis, catalogo }`), evitando uma rota/guard a mais.

## 5. Frontend (`web/`)

- Nova rota `/admin/permissoes`: Server Component, busca `GET /perfis` (via proxy), lista o catálogo de permissões em linhas e os perfis em colunas, com um toggle (switch/checkbox) por célula — visível apenas se `useMe()?.permissoes` tiver `perfis.ler`; toggles habilitados só se tiver `perfis.editar`.
- Novo proxy `web/app/api/perfis/route.ts` (`GET`) e `web/app/api/perfis/[id]/permissoes/route.ts` (`POST` para atribuir) e `web/app/api/perfis/[id]/permissoes/[permissaoId]/route.ts` (`DELETE` para revogar).
- `ShellChrome.tsx`: nova aba de navegação "Permissões" na lista `TABS`, com ícone `ShieldCheck` (lucide-react), visível só se o usuário tiver `perfis.ler`.
- `PageHeader` reaproveitado, mesmo padrão das outras telas.

## 6. Dados existentes

Como o admin do seed hoje tem permissões via `UsuarioPermissao` (que será removida), a migration apaga essa concessão individual. O novo seed, rodado logo após a migration, recria o acesso via perfil `ADMIN`. **Necessário rodar o seed manualmente após a migration**, assim como fizemos nas demandas anteriores.

## 7. Validação

- `npm run build` e `npm test` na API.
- `npm run build` no frontend.
- `npm audit --omit=dev` em ambos.
- Rodar o seed e conferir que o admin (`role: ADMIN`) continua com todas as permissões, agora via perfil.
