# Relatório — Upgrade do Prisma 7 para Prisma 8

Data: 2026-12-24

## Resumo

Migração concluída com sucesso, incluindo uma mudança de abordagem em relação ao plano original (documentada abaixo) e uma operação real em produção (também documentada e revertida/corrigida na hora).

## O que foi feito

1. **Dependências**: removidos `@prisma/client`, `@prisma/adapter-pg`, `prisma@7`; instalados `prisma@8.0.1` + `@prisma/orm-postgres`/`orm-framework`/`orm-family-sql`/`orm-target-postgres`/`orm-toolchain@8.0.1` + `temporal-polyfill`.
2. **Schema**: `api/prisma/schema.prisma` convertido para o formato nativo `api/prisma/contract.prisma` (não a wrapper `prisma7Schema` prevista inicialmente no plano — ver desvio abaixo), incluindo os 13 models + enum `Weekday`, as **33 políticas de RLS** declaradas como blocos `policy_select`/`policy_insert`/`policy_update`/`policy_delete`, e defaults de `id`/`updatedAt` via `@onCreate(uuid(7))`/`@onCreate(now()) @onUpdate(now())` (equivalentes ao comportamento antigo do client, que gerava esses valores em vez do banco).
3. **`api/prisma.config.ts`**: substitui `api/prisma7.config.ts` (removido), apontando para o contrato nativo.
4. **`api/src/prisma/prisma.service.ts`**: reescrito como provider NestJS que encapsula o client novo (`postgres({ contract, url })`), sem mais estender uma classe `PrismaClient` gerada (que não existe na v8).
5. **Helpers de RLS** (`with-auth-context.ts`, `with-permissions.ts`, `with-public-booking-context.ts`, `with-appointment-context.ts`, `with-audit-context.ts`, e os novos `with-*-context.ts` por serviço): reescritos para a API `db.transaction`/`tx.raw`/`tx.sql` da v8, mantendo a mecânica de `SET LOCAL`/variáveis de sessão Postgres que sustenta o RLS.
6. **Queries reescritas** em todos os serviços afetados (`appointment`, `audit`, `auth`, `barbershop`, `profile`, `public-booking`, `service`, `user`, `work-schedule`) e `seed.ts`, para a API encadeada (fluent query builder) da v8. Tratamento de erro (`record-not-found.ts`/`foreign-key-violation.ts`) adaptado para o novo formato de erro (`sqlState`, não mais `P2025`/`P2003`).
7. **Testes**: todos os `*.spec.ts` que mockavam `PrismaService` foram reescritos para o novo formato de chamada.
8. **`api/tsconfig.json`**: `resolveJsonModule` adicionado.
9. **`api/package.json`**: `engines.node: ">=24.11.0"` adicionado.
10. **`render.yaml`**: `NODE_VERSION` fixado; comandos de build/deploy atualizados para o novo fluxo de CLI do Prisma 8 e para `--config api/prisma.config.ts`.
11. **`DIRETRIZES.md`**: linha do ORM simplificada para `Prisma 8 (versão estável)` (sem comentário de versão excluída, conforme já alinhado); linha de conexão com banco atualizada para refletir que não há mais driver adapter na v8; "Última atualização" alterada para 2026-12-24.
12. **Migrations antigas** (`api/prisma/migrations/`): removidas, conforme o novo modelo de "contract" do Prisma 8 (histórico aplicado permanece na tabela `_prisma_migrations` do banco).

## Desvio do plano original (decisão levada ao dono do projeto durante a execução)

O plano previa manter `schema.prisma` via a wrapper `prisma7Schema()`. Durante a execução, confirmou-se **empiricamente contra produção** que essa wrapper não tem como descrever políticas de RLS — `prisma db sign` falhava permanentemente, listando as 33 policies como "extra" em relação ao contrato. A alternativa (`prisma db update`) apagaria as policies e desabilitaria RLS nas 7 tabelas para "sincronizar" com o contrato.

Essa situação foi levada ao dono do projeto em duas rodadas de decisão:
1. Confirmação explícita para rodar `db update` contra produção mesmo assim, para investigar (autorizado).
2. Confirmado que o Prisma 8 tem sintaxe nativa para declarar RLS no formato de contrato (`contract.prisma`, fora da wrapper), e decisão de seguir com o escopo maior que isso implicava (reescrever o schema inteiro no formato nativo, com as 33 policies declaradas) — autorizado.

**Operação real em produção durante a investigação:** `prisma db update` foi executado contra o banco de produção (com autorização explícita), desabilitando RLS e apagando as 33 policies por alguns instantes. As policies foram imediatamente recriadas a partir de um dump do estado exato do banco antes da operação (preservado em `specs/spec_2026-12-24_upgrade-prisma-8/rls-policies-live-dump.sql`), e a restauração foi confirmada na hora (33 policies, RLS habilitado nas 7 tabelas) — e reconfirmada várias vezes ao longo da execução e nesta validação final.

Outro ajuste pontual, também levado para aprovação: defaults de `id`/`updatedAt` (antes gerados pelo client do Prisma 7, não pelo banco) precisaram ser declarados explicitamente no `contract.prisma` via `@onCreate`/`@onUpdate` — aprovado por ser equivalente ao comportamento anterior, sem mudança de comportamento real.

## Validação final (Etapa 5, conferida de forma independente nesta sessão)

- `npx tsc --noEmit`: limpo.
- `npx oxlint --type-aware src/ test/`: limpo.
- `npx vitest run`: **128/128 testes passando** (27 arquivos de teste).
- `npm audit`: vulnerabilidade original do `mysql2` (via Prisma 7) **eliminada**. Surgiu uma nova, de severidade alta, em `tar` (via `prisma → @prisma/compute-sdk → @vercel/nft → @mapbox/node-pre-gyp`), sem fix direto disponível (`npm audit fix`/`--force` não resolvem sem forçar downgrade do próprio Prisma). Mesmo padrão de risco do achado anterior: é dependência de ferramenta de build do Prisma, não exercitada pelo runtime da aplicação — registrar como débito técnico (ver `DEBITOS.md`).
- **RLS em produção**: reconfirmado nesta validação final — 33 policies, RLS habilitado nas 7 tabelas (`Appointment`, `AppointmentService`, `AuditLog`, `Barbershop`, `BarbershopUser`, `Service`, `WorkSchedule`), idêntico ao estado anterior à migração.

## Conclusão

Migração concluída e validada. O objetivo original (eliminar a vulnerabilidade do `mysql2`) foi alcançado, ao custo de uma reescrita completa da camada de dados (maior do que o previsto inicialmente, por causa do suporte a RLS). Uma nova vulnerabilidade de severidade alta (`tar`) foi introduzida como dependência de build do próprio Prisma — mesmo padrão de risco teórico-não-explorável do caso anterior, a ser registrado como débito técnico.

Nenhum commit ou push foi realizado — aguardando autorização explícita do dono do projeto.
