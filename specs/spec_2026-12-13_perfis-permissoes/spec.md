# Spec — Permissões por perfil e tela de administração

Data: 2026-12-13

## Ideia central

Substituir o sistema de permissões por usuário (`UsuarioPermissao`) por um sistema de permissões por **perfil** (`Perfil` + `PerfilPermissao`), e construir uma tela administrativa que lista o catálogo de permissões e permite atribuí-las/revogá-las por perfil.

## Objetivo

- Introduzir um catálogo de perfis (`Perfil`), um por valor de `role` (`ADMIN`, `BARBEIRO`).
- Mover a atribuição de permissões do nível de usuário para o nível de perfil (`PerfilPermissao`).
- Criar uma tela no admin para visualizar o catálogo de permissões e gerenciar quais permissões cada perfil tem.

## Necessidade

Hoje cada usuário tem suas próprias permissões atribuídas individualmente (`UsuarioPermissao`), o que exigiria conceder permissão usuário por usuário conforme a base cresce. Agrupar por perfil (role) torna a gestão mais simples e alinhada ao próprio conceito de `role` já existente no sistema.

## Modelo de dados (confirmado)

- `Perfil`: `id`, `role` (enum `Role`, único), `descricao`, `createdAt`, `desactiveAt`.
- `PerfilPermissao`: `id`, `perfilId`, `permissaoId`, `createdAt`, `deletedAt` (soft-revoke, mesmo padrão já usado em `UsuarioPermissao`).
- `UsuarioPermissao` é removida (tabela dropada).
- `User.role` permanece como campo direto no usuário (representatividade/regras de negócio), sem relação nova usuário↔perfil.

## Fluxo de autorização (confirmado)

- `JwtAuthGuard`: ao invés de buscar `UsuarioPermissao` do usuário, busca o `Perfil` cujo `role` bate com `payload.role` e lê as `PerfilPermissao` ativas (`deletedAt: null`) desse perfil, formando `request.user.permissoes`.
- Se o `Perfil` estiver com `desactiveAt` preenchido, o usuário fica sem nenhuma permissão.

## Regras de seed (confirmado)

- Cria os perfis `ADMIN` e `BARBEIRO` com descrição.
- Perfil `ADMIN` recebe todas as permissões do catálogo.
- Perfil `BARBEIRO` nasce sem nenhuma permissão.

## Tela de permissões (novo)

- Nova página no admin: lista o catálogo de permissões e os perfis existentes, com toggle para atribuir/revogar cada permissão por perfil.
- Novas permissões no catálogo para proteger a própria tela: `perfis.ler` (visualizar) e `perfis.editar` (atribuir/revogar).
- Novo guard `PerfilPermissaoGuard`, mesmo padrão dos guards já existentes (`UserPermissaoGuard`, `BarbeariaPermissaoGuard`).

## Pontos afetados

- `api/prisma/schema.prisma`: novos modelos `Perfil`/`PerfilPermissao`, remoção de `UsuarioPermissao`.
- `api/src/seed.ts`: criação dos perfis e atribuição de permissões.
- `api/src/auth/jwt-auth.guard.ts`: nova lógica de busca de permissões via perfil.
- Novo módulo `api/src/perfil/` (controller, service, guard) com rotas para listar perfis+permissões e atribuir/revogar.
- Frontend: nova página `/admin/permissoes` (ou similar), nova entrada na navegação, novo proxy de API.

## Fora de escopo

- Um usuário ter mais de um perfil simultaneamente (continua 1 role = 1 perfil).
- Qualquer tela de gestão do catálogo de permissões em si (criar/editar/remover permissões do catálogo) — só a atribuição aos perfis.
