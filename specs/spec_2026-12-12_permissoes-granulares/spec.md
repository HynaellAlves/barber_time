# Spec — Permissões granulares por rota

Data: 2026-12-12

## Ideia central

Substituir o controle de acesso implícito atual (qualquer usuário logado acessa qualquer rota protegida por `JwtAuthGuard`) por um sistema de permissões explícitas, granulares por rota e ação, com checagem pontual dentro de cada handler — sem decorator ou guard de autorização automático. Usar esse sistema para proteger, desde já, as novas rotas de editar e remover usuário.

## Objetivo

Garantir que cada rota da API só seja acessível por usuários que possuam a permissão correspondente, atribuída explicitamente a cada usuário via uma relação própria no banco.

## Necessidade

Hoje existem apenas duas roles (`ADMIN`, `BARBEIRO`) e poucas rotas, nenhuma delas com distinção de acesso além de "estar logado". Este é o momento mais barato para introduzir controle de acesso granular, antes que o número de rotas e perfis cresça. Além disso, as novas operações de editar e remover usuário (`PATCH`/`DELETE /users/:id`) precisam de um guard de autorização — e o dono do projeto optou por já implementar o sistema de permissões granular ao invés de um guard simples baseado em role.

## Modelo de dados

- `Permissao` (catálogo): `id`, `chave` (única), `descricao`.
- `UsuarioPermissao` (relação): `userId`, `permissaoId`, único por par.
- `User`: novo campo `desactiveAt` (nullable), usado para o soft delete (desativação) do usuário.

## Convenção de nomenclatura das permissões

Formato `rota.ação`, em português, com as ações: `criar`, `ler`, `editar`, `desativar`.

Catálogo inicial:
- `usuarios.criar`, `usuarios.ler`, `usuarios.editar`, `usuarios.desativar`
- `barbearias.criar`, `barbearias.ler`

## Fluxo de autorização

- As permissões **não** são embutidas no JWT. O `JwtAuthGuard` (genérico, já existente, compartilhado por todos os controllers) já consulta o banco a cada request para validar se a sessão/token ainda é válida — nessa mesma consulta, passa a buscar também o conjunto atual de permissões do usuário e anexá-lo a `request.user.permissoes`. Isso garante que uma permissão revogada deixe de valer imediatamente na próxima requisição, sem depender de novo login ou expiração de sessão.
- A autorização por permissão é feita por **um guard próprio por rota principal** (um por controller — ex. `UserPermissaoGuard` para `/users`, `BarbeariaPermissaoGuard` para `/barbearias`), aplicado via `@UseGuards` no controller inteiro, executado após o `JwtAuthGuard`. Cada guard mapeia internamente o verbo HTTP para a ação (`POST`→`criar`, `GET`→`ler`, `PATCH`→`editar`, `DELETE`→`desativar`) e verifica se `request.user.permissoes` contém a chave `"<rota>.<ação>"` correspondente. Não há um guard de permissão genérico único compartilhado entre controllers — cada recurso tem o seu.
- `role` (`ADMIN`/`BARBEIRO`) permanece no sistema apenas para as regras de negócio já existentes (ex.: exigir `barbeariaId` para `BARBEIRO`); deixa de ser usado para controlar acesso a rotas.
- No frontend, as permissões chegam via `/auth/me` (que passa a retornar também `permissoes`) e alimentam o `MeContext` a cada carregamento/refresh de página — como a leitura já acontece no Server Component a cada request, o conjunto de permissões exibido na UI está sempre atualizado, na mesma lógica do fluxo da API.

## Regras de atribuição

- O usuário administrador criado pelo seed recebe automaticamente todas as permissões do catálogo.
- Um usuário `BARBEIRO` recém-criado nasce sem nenhuma permissão; atribuição é manual e feita depois (fora do escopo desta demanda, não há tela/endpoint para isso ainda).

## Pontos afetados

- `api/prisma/schema.prisma`: novos modelos `Permissao` e `UsuarioPermissao`.
- Script de seed do admin: concessão de todas as permissões.
- `api/src/auth/jwt-auth.guard.ts`: além de validar a sessão, passa a buscar as permissões atuais do usuário e anexar a `request.user.permissoes`.
- `api/src/auth/auth.service.ts`: `me()` passa a retornar também `permissoes`.
- `api/src/user/user.controller.ts` e `user.service.ts`: novas rotas `PATCH /users/:id` (editar) e `DELETE /users/:id` (desativar, soft delete), checagem de permissão nessas e nas rotas já existentes (`POST`/`GET /users`).
- `api/src/barbearia/barbearia.controller.ts`: checagem de permissão nas rotas já existentes (`POST`/`GET /barbearias`).
- Rotas de `auth` (`login`, `logout`, `me`) não recebem checagem de permissão — login é pública, logout/me exigem apenas estar logado.
- Frontend (`web/`): `MeContext` passa a expor também as permissões do usuário logado; UI de editar/remover usuário condicionada a essas permissões; novas rotas proxy (`app/api/users/[id]/route.ts` ou equivalente) para `PATCH`/`DELETE`.

## Fora de escopo

- Tela ou endpoint para gerenciar/atribuir permissões a usuários (fica só no banco por enquanto).
- Um guard de permissão genérico único compartilhado entre todos os controllers — cada recurso principal tem o seu próprio guard.
- Alteração do uso de `role` para regras de negócio já existentes.
