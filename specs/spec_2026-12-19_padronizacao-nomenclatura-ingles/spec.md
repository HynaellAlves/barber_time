# Spec: Padronização de nomenclatura para inglês

## Objetivo

Eliminar a mistura de português e inglês identificada em tabelas, colunas, rotas, arquivos, pastas, classes e funções do projeto, padronizando tudo para **inglês**. Hoje a inconsistência está concentrada principalmente no eixo "usuário" (model `User`/rota `users` em inglês convivendo com `Barbearia`/`Perfil`/`Auditoria` em português), mas a decisão agora é ir além desse eixo único e levar o projeto inteiro para inglês, de uma vez, nesta spec.

## Necessidade

Levantamento anterior (ver conversa/relatório que originou esta spec) mostrou:
- Mesmo recurso de domínio nomeado diferente em camadas adjacentes (API `users` em inglês, tela `/admin/usuarios` em português).
- Campo `desactiveAt` no schema Prisma: grafia híbrida inválida, nem inglês (`deactivatedAt`) nem português (`desativadoEm`).
- Guards/classes com nome misto (`UserPermissaoGuard` = inglês + português no mesmo identificador).
- Chaves de permissão (`usuarios.ler`, `barbearias.criar` etc.) 100% em português, usadas também dentro de SQL raw de RLS (policies e functions), o que aumenta o risco de qualquer rename pela metade quebrar silenciosamente a autorização em runtime.

Sem padronização, cada nova feature tende a repetir a inconsistência (como já ocorreu), e revisões de código exigem tradução mental constante entre os dois idiomas.

## Pontos afetados (inventário já levantado)

- **Prisma schema** (`api/prisma/schema.prisma`): 9 models, todos os campos, 0 enums (role é string livre).
- **Migrations**: histórico de 15; 4 delas (`20261215025306_rls_app_role`, `20261215025437_rls_policies`, `20261215031912_rls_permissao_fix`, `20261216004957_barbearia_usuario_delete_policy`) contêm SQL raw com nomes de tabela/coluna/chave de permissão como string literal dentro de policies RLS e da function `app_permissao_para_auditoria`/`app_tem_permissao`.
- **Backend** (`api/src/`): 6 controllers, 18 rotas, 5 guards, 7 services, 12 testes, 1 seed.
- **Frontend** (`web/app/`): 13 proxies de rota, 5 pastas de página admin, 2 contexts, 4 arquivos de lib, 14 testes.
- **Specs antigas** (24 pastas em `specs/`): citam os nomes atuais como documentação histórica. **Não serão alteradas retroativamente** — ver "Fora de escopo".

## Mapeamento de nomes (PT atual → EN alvo)

### Models Prisma
| Atual | Novo |
|---|---|
| `User` | `User` (já em inglês, mantém) |
| `Credencial` | `Credential` |
| `Barbearia` | `Barbershop` |
| `BarbeariaUsuario` | `BarbershopUser` |
| `Permissao` | `Permission` |
| `Perfil` | `Profile` |
| `PerfilPermissao` | `ProfilePermission` |
| `Sessao` | `Session` |
| `AuditoriaLog` | `AuditLog` |

### Campos (por model, principais)
| Atual | Novo |
|---|---|
| `nome` | `name` |
| `senha` | `password` |
| `descricao` | `description` |
| `chave` | `key` |
| `entidade` / `entidadeId` | `entity` / `entityId` |
| `acao` | `action` |
| `desactiveAt` | `deactivatedAt` |
| `barbeariaId` | `barbershopId` |
| `userId`, `role`, `token`, `payload`, `userEmail`, `createdAt`, `updatedAt`, `deletedAt`, `expiresAt` | já em inglês, mantêm |
| relação `barbeariaVinculos` (em `User`) | `barbershopLinks` |
| relação `usuarios` (em `Barbearia`) | `users` |
| relação `perfis` (em `Permissao`) | `profiles` |
| relação `permissoes` (em `Perfil`) | `permissions` |

### Valores de role (seed + dados existentes)
| Atual | Novo |
|---|---|
| `ADMIN` | `ADMIN` (mantém) |
| `BARBEIRO` | `BARBER` |

### Chaves de permissão (catálogo + RLS)
| Atual | Novo |
|---|---|
| `usuarios.{criar,ler,editar,desativar}` | `users.{create,read,edit,deactivate}` |
| `barbearias.{criar,ler,editar,excluir}` | `barbershops.{create,read,edit,delete}` |
| `perfis.{ler,criar,editar}` | `profiles.{read,create,edit}` |
| `auditoria.ler` | `audit.read` |

### Rotas de backend (`api/src/*/\*.controller.ts`)
| Atual | Novo |
|---|---|
| `GET /auditoria` | `GET /audit` |
| `POST/GET/PATCH/DELETE /barbearias(/:id)` | `.../barbershops(/:id)` |
| `GET/POST/DELETE /perfis(/:id/permissoes(/:permissaoId))` | `.../profiles(/:id/permissions(/:permissionId))` |
| `POST/GET/PATCH/POST /users...desativar/reativar` | mantém `users`, troca `desativar`→`deactivate`, `reativar`→`reactivate` |
| `auth`, `login`, `logout`, `me` | mantêm (já inglês) |

### Pastas/arquivos backend (`api/src/`)
| Atual | Novo |
|---|---|
| `auditoria/` | `audit/` |
| `barbearia/` | `barbershop/` |
| `perfil/` | `profile/` |
| `user/` | mantém |
| `user-permissao.guard.ts` → `UserPermissaoGuard` | `user-permission.guard.ts` → `UserPermissionGuard` |
| `barbearia-permissao.guard.ts` → `BarbeariaPermissaoGuard` | `barbershop-permission.guard.ts` → `BarbershopPermissionGuard` |
| `perfil-permissao.guard.ts` → `PerfilPermissaoGuard` | `profile-permission.guard.ts` → `ProfilePermissionGuard` |
| `auditoria-permissao.guard.ts` → `AuditoriaPermissaoGuard` | `audit-permission.guard.ts` → `AuditPermissionGuard` |

### Frontend — proxies (`web/app/api/`)
| Atual | Novo |
|---|---|
| `barbearias(/[id])` | `barbershops(/[id])` |
| `perfis(/[id]/permissoes(/[permissaoId]))` | `profiles(/[id]/permissions(/[permissionId]))` |
| `auditoria` | `audit` |
| `users(/[id](/desativar\|reativar))` | mantém `users`, troca `desativar`/`reativar` → `deactivate`/`reactivate` |

### Frontend — páginas (`web/app/(shell)/admin/`)
| Atual | Novo |
|---|---|
| `usuarios` | `users` |
| `barbearias` | `barbershops` |
| `perfis` | `profiles` |
| `permissoes` | `permissions` |
| `auditoria` | `audit` |

### Frontend — contexts/libs
| Atual | Novo |
|---|---|
| `BarbeariasContext.tsx` | `BarbershopsContext.tsx` |
| `criarContextoComCache.tsx` | `createCachedContext.tsx` |
| `buscarMe` / `buscarBarbearias` (funções internas) | `fetchMe` / `fetchBarbershops` |
| `estaExpirado` (`cache.ts`) | `isExpired` |
| `formatadores/` (`formatarCpf`, `formatarTelefone`) | `formatters/` (`formatCpf`, `formatPhone`) |
| `apiFetch.ts` | mantém (já inglês) |
| `MeContext.tsx` | mantém (já inglês) |

## Método

1. **Banco de dados**: alterar `schema.prisma` com os novos nomes (`@@map` não é necessário se o nome do model já é o nome final da tabela — o Prisma recria a tabela via migration). Gerar **uma migration nova** que faça `ALTER TABLE/COLUMN RENAME` para cada item renomeado (preserva dados; não é drop+create) e **recrie** as policies RLS e functions (`app_tem_permissao`, `app_permissao_para_auditoria`) com os literais atualizados (nomes de tabela e chaves de permissão em inglês). Atualizar o `DATABASE_URL_APP`/grants se necessário (não deve mudar, grants são por `ALL TABLES`, não por nome).
2. **Seed**: atualizar `seed.ts` com as novas chaves de permissão e o novo valor de role `BARBER`. Rodar seed em ambiente de desenvolvimento para validar que o catálogo novo é criado corretamente (upsert por campo único já muda de valor, então registros antigos em banco de dev precisarão de atenção — detalhar isso na Etapa 2/plan.md).
3. **Backend**: renomear pastas/arquivos/classes/rotas/DTOs conforme mapeamento. Regenerar Prisma Client (`npx prisma generate`) após migration. Atualizar os 12 testes backend para os novos nomes.
4. **Frontend**: renomear pastas de página, arquivos de proxy, contexts, libs, conforme mapeamento. Atualizar os 14 testes frontend.
5. **Validação**: `npm audit`, typecheck, lint, suite completa (backend + frontend), build, em cada Etapa conforme FLUXOS.md.

## Fora de escopo

- Feature "visão de barbeiro" (rotas novas, guards, telas, permissões) — fica para depois desta padronização, por decisão explícita do dono do projeto.
- Alteração retroativa das 24 pastas de `specs/` já existentes (documentação histórica; mantêm os nomes antigos como registro do que foi decidido em cada época).
- Qualquer mudança de comportamento funcional do sistema — esta spec é puramente de nomenclatura; nenhuma regra de negócio, permissão efetiva ou fluxo muda.
- Tradução de `Barbearia`/`Barbershop` como termo de marca/UI visível ao usuário final (textos de interface em português como "Bem-vindo", rótulos de botão etc.) — a padronização cobre nomes técnicos (schema, rotas, arquivos, código), não o idioma da interface do produto.
