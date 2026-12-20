# Plano técnico: Padronização de nomenclatura para inglês

Decisões confirmadas com o dono do projeto:
1. Textos de UI visível ao usuário final (rótulos, mensagens) permanecem em português — só nomenclatura técnica muda.
2. `BARBEIRO` → `BARBER` é mudança de valor de dado, não só de nome de campo.
3. **Banco de desenvolvimento pode ser limpo** — elimina a necessidade de migrations que preservem dados existentes. A migration nova recria o schema do zero (via `prisma migrate reset` ou uma migration squash) e o seed recria o catálogo com os nomes novos.

## 1. Prisma (`api/prisma/schema.prisma`)

Aplicar o mapeamento de models/campos da spec.md. Pontos técnicos:
- Renomear os 9 models e os campos listados.
- `User.barbeariaVinculos` → `User.barbershopLinks`; `Barbearia.usuarios` → `Barbershop.users`; `Permissao.perfis` → `Permission.profiles`; `Perfil.permissoes` → `Profile.permissions`.
- `desactiveAt` → `deactivatedAt` em `User` e `Profile`.
- Nenhum `@@map` custom existe hoje (tabela usa o nome do model) — manter assim, só muda o nome do model (que vira o nome da tabela).

## 2. Migration (`api/prisma/migrations/`)

Estratégia (banco de dev pode ser limpo):
1. Rodar `npx prisma migrate reset` localmente para dev (apaga dados, não o histórico de migrations ainda).
2. Com schema já atualizado, rodar `npx prisma migrate dev --name padronizacao_nomenclatura_ingles`, que gera a migration de `DROP`/`CREATE` (ou rename, dependendo de como o Prisma detecta a diferença — como é rename de todas as tabelas, tende a gerar drop+create; aceitável porque o banco de dev será limpo e reseedado).
3. **Reescrever manualmente, na migration gerada**, o bloco de SQL raw das 4 migrations antigas de RLS (policies + functions `app_tem_permissao`, `app_permissao_para_auditoria`) com os nomes novos:
   - Tabelas: `"Barbershop"`, `"BarbershopUser"`, `"Permission"`, `"AuditLog"`.
   - Chaves de permissão: `'users.create'`, `'users.edit'`, `'users.deactivate'`, `'barbershops.create'`, `'barbershops.read'`, `'barbershops.edit'`, `'barbershops.delete'`, `'profiles.read'`, `'profiles.create'`, `'profiles.edit'`, `'audit.read'`.
   - Strings de ação da function `app_permissao_para_auditoria` (ex. `'Barbearia:CRIAR'` → `'Barbershop:CREATE'`, `'User:CRIAR'`→`'User:CREATE'`, `'User:EDITAR'`→`'User:EDIT'`, `'User:DESATIVAR'`→`'User:DEACTIVATE'`, `'User:ATIVAR'`→`'User:REACTIVATE'`, `'PerfilPermissao:ATRIBUIR_PERMISSAO'`→`'ProfilePermission:ASSIGN_PERMISSION'`).
4. Confirmar que o role da conexão de app (`barber_time_app`) e seus grants continuam válidos (grants são por `ALL TABLES`, não citam nomes — não deveria precisar de ajuste, mas validar após a migration).
5. Regenerar o Prisma Client (`npx prisma generate`).

## 3. Seed (`api/src/seed.ts`)

- Atualizar `CATALOGO_PERMISSOES` com as 12 chaves novas (`users.*`, `barbershops.*`, `profiles.*`, `audit.read`).
- Atualizar `CATALOGO_PERFIS` trocando `'BARBEIRO'` por `'BARBER'`.
- Rodar `npx prisma db seed` após a migration/reset para recriar admin + perfis + permissões com os nomes novos.

## 4. Backend (`api/src/`)

Renomear pastas e arquivos:
- `auditoria/` → `audit/` (controller, service, guard, módulo, testes)
- `barbearia/` → `barbershop/`
- `perfil/` → `profile/`
- `user/` permanece, mas `user-permissao.guard.ts` → `user-permission.guard.ts`

Renomear classes/identificadores:
- `AuditoriaController`→`AuditController`, `AuditoriaService`→`AuditService`, `AuditoriaPermissaoGuard`→`AuditPermissionGuard`, `AuditoriaModule`→`AuditModule`
- `BarbeariaController`→`BarbershopController`, `BarbeariaService`→`BarbershopService`, `BarbeariaPermissaoGuard`→`BarbershopPermissionGuard`, `BarbeariaModule`→`BarbershopModule`
- `PerfilController`→`ProfileController`, `PerfilService`→`ProfileService`, `PerfilPermissaoGuard`→`ProfilePermissionGuard`, `PerfilModule`→`ProfileModule`
- `UserPermissaoGuard`→`UserPermissionGuard` (arquivo já citado acima)

Rotas (dentro de cada controller, decorators `@Controller`/`@Get`/`@Post`/etc.):
- `@Controller('auditoria')` → `@Controller('audit')`
- `@Controller('barbearias')` → `@Controller('barbershops')`
- `@Controller('perfis')` → `@Controller('profiles')`, sub-rota `:id/permissoes` → `:id/permissions`, param `:permissaoId` → `:permissionId`
- `@Controller('users')` permanece; `/desativar` → `/deactivate`, `/reativar` → `/reactivate`

Atualizar os 12 testes (`.spec.ts`) para os novos nomes de classe/rota/model.

Verificar e atualizar `app.module.ts` (imports dos módulos renomeados) e qualquer `main.ts`/bootstrap que referencie nomes.

## 5. Frontend (`web/app/`)

Proxies (`web/app/api/`):
- `auditoria/route.ts` → `audit/route.ts`
- `barbearias/route.ts`, `barbearias/[id]/route.ts` → `barbershops/...`
- `perfis/route.ts`, `perfis/[id]/permissoes/route.ts`, `perfis/[id]/permissoes/[permissaoId]/route.ts` → `profiles/...permissions/[permissionId]/...`
- `users/[id]/desativar/route.ts` → `.../deactivate/route.ts`; `reativar` → `reactivate/route.ts`
- `users/*` (demais) permanecem

Páginas (`(shell)/admin/`):
- `usuarios/` → `users/`
- `barbearias/` → `barbershops/`
- `perfis/` → `profiles/`
- `permissoes/` → `permissions/`
- `auditoria/` → `audit/`

Dentro de cada página, atualizar imports/paths que referenciam as pastas renomeadas, além dos arquivos auxiliares específicos de cada tela (ex. `PerfisTabela.tsx`, `UsuariosTabela.tsx`, `UsuarioAcoes.tsx` — manter nomes de componente em português pois são nomes de UI/domínio do produto já estabelecidos, OU renomear também para inglês por consistência total? **Decisão necessária**: ver seção "Pontos em aberto".

Contexts/libs:
- `BarbeariasContext.tsx` → `BarbershopsContext.tsx` (incluindo nomes internos `BarbeariasProvider`→`BarbershopsProvider`, `BarbeariasDados`→`BarbershopsData`, `useBarbearias`→`useBarbershops`)
- `criarContextoComCache.tsx` → `createCachedContext.tsx`
- `buscarMe`/`buscarBarbearias` → `fetchMe`/`fetchBarbershops`
- `estaExpirado` (`cache.ts`) → `isExpired`
- `formatadores/` → `formatters/`, `formatarCpf`→`formatCpf`, `formatarTelefone`→`formatPhone`

Atualizar `NAV_ITEMS` (`navItems.ts`) com os novos `href`/`permissao` (chaves de permissão em inglês).

Atualizar `AuthGate.tsx` (campo `barbearias.ler` → `barbershops.read` na checagem de permissão) e os 6 testes de `AuthGate.test.tsx`.

Atualizar os 14 testes frontend para os novos nomes.

## Decisões confirmadas (pontos antes em aberto)

1. **Componentes de UI específicos de tela** também entram no escopo: `PerfisTabela.tsx`→`ProfilesTable.tsx`, `UsuariosTabela.tsx`→`UsersTable.tsx`, `UsuarioAcoes.tsx`→`UserActions.tsx`, `EditarPermissoesCampos.tsx`→`EditPermissionsFields.tsx` e demais arquivos/componentes de tela com nome em português — levantar a lista completa de cada pasta de página (`admin/{users,barbershops,profiles,permissions,audit}`) durante a Etapa 4 e renomear junto, mantendo os textos visíveis ao usuário (JSX/strings) em português.
2. **Variável de ambiente** `SEED_ADMIN_SENHA` → `SEED_ADMIN_PASSWORD`. Atualizar `api/.env`, `api/.env.example`, `.env` local. A troca da variável em produção (Render) é ação manual do dono do projeto — avisar no relat.md da Etapa 5 que isso fica pendente fora do código.

## Testes a ajustar/criar

- 12 `.spec.ts` backend: atualizar imports, nomes de classe, paths de rota, valores de role/chave de permissão usados em mocks e asserts.
- 14 `.test.ts(x)` frontend: mesma atualização — paths de proxy, nomes de contexto/hook, chaves de permissão.
- Nenhum teste novo é necessário além dos já existentes (esta é uma mudança de nomenclatura, não de comportamento) — a suíte existente, passando com os nomes novos, já comprova que nada quebrou.

## Ordem de execução sugerida (Etapa 4)

1. Schema + migration + seed (banco).
2. Backend: renomear pastas/arquivos/classes/rotas, ajustar `app.module.ts`, rodar `npx prisma generate`.
3. Backend: ajustar os 12 testes, rodar suíte backend.
4. Frontend: renomear proxies, páginas, contexts, libs.
5. Frontend: ajustar os 14 testes, rodar suíte frontend.
6. `npm audit` (ambos workspaces), typecheck, lint, build (ambos).

## Fora de escopo (reforçado da spec.md)

- Feature "visão de barbeiro".
- Specs antigas em `specs/`.
- Textos de interface visíveis ao usuário final.
