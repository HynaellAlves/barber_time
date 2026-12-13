# Relatório de validação — Permissões granulares por rota

Data: 2026-12-13

## O que foi feito vs. planejado

Executado integralmente conforme `plan.md`, sem desvios de arquitetura:

- Modelos `Permissao`/`UsuarioPermissao` e campo `User.desactiveAt` criados via migration (`20261213194935_permissoes_granulares`), aplicada ao banco (duas tentativas — a primeira falhou por um erro transitório do shadow database do Prisma no Postgres hospedado, "permission denied to terminate process"; a segunda tentativa aplicou normalmente).
- `seed.ts` reescrito para popular o catálogo de permissões e garantir que o admin tenha todas elas, de forma idempotente.
- `JwtAuthGuard` passa a buscar as permissões do usuário a cada request, na mesma consulta que já valida a sessão.
- `UserPermissaoGuard` e `BarbeariaPermissaoGuard` criados e aplicados nos respectivos controllers.
- Novas rotas `PATCH /users/:id` (editar) e `DELETE /users/:id` (desativar) implementadas, reaproveitando as validações de `barbeariaId`/role já existentes no `create`.
- `AuthService.me()` passa a retornar `permissoes`.
- Frontend: `MeContext` expõe `permissoes`; UI de editar/desativar usuário condicionada a elas; badge "Desativado" na tabela; novo proxy `app/api/users/[id]/route.ts`.

## Build e testes

- API: `npm run build` — sucesso. `npm test` — 1 arquivo, 1 teste, passou.
- Frontend: `npm run build` — sucesso, incluindo a nova rota `/api/users/[id]`.

## Auditoria de dependências

- `npm audit --omit=dev` na API e no frontend: 0 vulnerabilidades em ambos.

## Verificação funcional e achados

Ao inspecionar o banco (leitura), identifiquei que já existiam 2 usuários `ADMIN` reais além do admin do seed (`dniel@barbertime.com`, `gsantos@barbertime.com`), que ficariam sem nenhuma permissão após a migration — e um usuário `BARBEIRO` de teste (`teste@gmail.com`) já com `desactiveAt` preenchido, confirmando que o fluxo de desativação funcionou ponta a ponta durante os testes manuais do dono do projeto.

Reportado o achado, o dono do projeto optou por remover os 3 usuários (mantendo só o admin do seed) em vez de conceder permissões a eles. Ação executada:

1. Removidos `dniel@barbertime.com`, `gsantos@barbertime.com` e `teste@gmail.com`, junto com seus registros dependentes (`UsuarioPermissao`, `Sessao`, `BarbeariaUsuario`, `Credencial`), dentro de uma transação.
2. Seed re-executado: confirmado que `admin@barbertime.com` é o único usuário restante, com todas as 6 permissões do catálogo.

## Pontos de segurança/quebras observados

- Nenhuma quebra remanescente. A quebra potencial identificada (admins sem permissão) foi resolvida removendo os usuários afetados, por decisão do dono do projeto.
- Quebra esperada e intencional (já prevista na Etapa 3): qualquer futuro usuário `BARBEIRO` nasce sem permissões e não acessa `/users`/`/barbearias` até receber permissões manualmente no banco — comportamento definido na spec.
- `proxy.ts` continua protegendo só `/` (gap pré-existente, fora do escopo desta demanda, não alterado).
