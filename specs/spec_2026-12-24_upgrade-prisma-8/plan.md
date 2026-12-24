# Plan — Upgrade do Prisma 7 para Prisma 8

## Resumo do impacto (confirmado via documentação oficial)

Esta não é uma troca de versão simples: o Prisma 8 substitui completamente o client gerado e a API de queries. Afeta 9 arquivos de serviço + `seed.ts` + todos os helpers `with*Context` (RLS) + todos os testes unitários que mockam `PrismaService`.

## 1. Dependências (`api/package.json`)

Remover:
- `@prisma/client`
- `@prisma/adapter-pg`
- `prisma` (versão 7)

Adicionar:
- `prisma@^8.0.1` (devDependency)
- `@prisma/orm-postgres@^8.0.1`
- `@prisma/orm-framework@^8.0.1`
- `@prisma/orm-family-sql@^8.0.1`
- `@prisma/orm-target-postgres@^8.0.1`
- `@prisma/orm-toolchain@^8.0.1`
- `pg@^8.22` e `@types/pg@^8.20` (atualizar versões mínimas se necessário)
- `temporal-polyfill`
- `dotenv` (já existe como devDependency — mover para dependency se o `prisma.config.ts`/`src/db.ts` precisarem dele em runtime, não só em dev)

Pré-requisito confirmado: Node 24.21 instalado localmente já atende ao mínimo exigido (24.11+).

**Travar a versão do Node para produção** (achado da Etapa 3 — hoje não há nenhuma versão fixada):
- Adicionar `"engines": { "node": ">=24.11.0" }` em `api/package.json`.
- Adicionar a variável `NODE_VERSION` (valor `24.21.0` ou a LTS mais recente da linha 24 disponível no Render) em `render.yaml`, para garantir que o build de produção também rode em Node compatível com o Prisma 8.

## 2. Schema: formato nativo `contract.prisma` (revisado — a wrapper `prisma7Schema` não suporta RLS)

**Mudança de abordagem confirmada durante a execução e aprovada pelo dono do projeto:** a wrapper `prisma7Schema()` (que mantinha o `schema.prisma` atual) não tem como descrever as políticas de RLS do banco, o que bloqueia `db sign` de forma permanente e sem solução (confirmado empiricamente contra produção). O formato nativo `contract.prisma` suporta RLS como construto de primeira classe:

- `@@rls` dentro de um model habilita RLS na tabela.
- `namespace unbound { role app_user {} }` declara um role que as policies referenciam (Prisma não cria/apaga o role em si — isso continua exigindo SQL cru de setup, ver abaixo).
- Blocos `policy_select`/`policy_insert`/`policy_update`/`policy_delete`/`policy_all`, com `target`, `roles`, `using = sql\`...\``, `withCheck = sql\`...\``, `permissive`.

Trabalho necessário:

1. Reescrever `api/prisma/schema.prisma` → `api/prisma/contract.prisma` (ou caminho equivalente que o `contract` do config apontar), convertendo os 13 models + enum `Weekday` para a sintaxe nativa do contrato (não é só renomear — confirmar diferenças de sintaxe de tipos/relations contra os typings do pacote instalado durante a execução).
2. Declarar as **33 policies de RLS atuais** como blocos `policy_*`, usando como fonte de verdade o dump já extraído do banco ao vivo nesta Etapa 4 (texto exato de `qual`/`with_check` de cada uma, já coletado e usado para restaurar o RLS em produção após o teste de `db update`).
3. `role app_user {}` (ou nome equivalente) declarado no namespace, mapeando para o role de banco que a aplicação já usa hoje (`barber_time_app`, visto em `DATABASE_URL_APP`) — confirmar se o contrato referencia um role pelo nome exato já existente no Postgres ou se exige criar um novo; criação de role em si (`CREATE ROLE`/`GRANT`) continua fora do contrato, via SQL cru em uma migration, conforme a doc já confirmou.
4. `prisma.config.ts` passa a apontar `contract: "./prisma/contract.prisma"` (formato nativo), não mais `prisma7Schema(...)`.
5. Remover `api/prisma7.config.ts`.
6. Atualizar `render.yaml` (raiz do repo): trocar todas as referências a `--config api/prisma7.config.ts` para `--config api/prisma.config.ts`, e os comandos de `prisma generate`/`prisma migrate deploy` para o novo fluxo (ver seção 4).

**Já feito nesta Etapa 4, antes desta revisão (mantido, não refazer):** o teste de `db update` em produção (autorizado explicitamente) confirmou que ele desabilita RLS + apaga as 33 policies: isso foi revertido na hora, com as policies recriadas idênticas a partir de um dump do estado live do banco (`pg_policies`), e a restauração foi verificada (33 policies, RLS habilitado nas 7 tabelas, conferido depois). Usar esse mesmo dump como fonte de verdade para o passo 2 acima, em vez de reconstruir a partir das migrations antigas.

## 3. `tsconfig.json` (api)

Ler o `tsconfig.json` atual antes de editar. Ajustar:
- `"module": "nodenext"`
- `"moduleResolution": "nodenext"`
- `"resolveJsonModule": true`
- Não adicionar `"type": "module"` no `package.json` se já não existir (o projeto já é `"type": "module"`, conforme visto em `api/package.json` — confirmar que nada quebra).

## 4. Migração de schema/migrations (fluxo de CLI)

Nesta ordem, dentro de `api/`:

1. `npx prisma contract emit` — gera `contract.json`/`contract.d.ts` a partir do `schema.prisma` via wrapper.
2. `npx prisma db sign` — assina o banco de produção/dev com o contrato atual (deve reportar "sem operações" já que o schema não muda).
3. `npx prisma migration plan --name init` — cria a baseline em `prisma/migrations/app/<timestamp>_baseline`.
4. `npx prisma db migrate` — aplica (esperado "no operations" num banco já migrado).
5. Remover a pasta antiga `api/prisma/migrations/` (as migrations legadas da v7) **só depois de confirmar** que `db sign`/`db migrate` rodaram sem diffs — o histórico aplicado continua em `_prisma_migrations` no banco, que pode ser mantido ou descartado depois, sem pressa.
6. `npx prisma --version` deve reportar `8.0.1` ou superior; `npx prisma db verify` deve confirmar que o banco bate com o contrato.

## 5. `src/prisma/prisma.service.ts` (reescrita)

Hoje, `PrismaService` **estende** `PrismaClient` (padrão não suportado na v8, pois não há mais client gerado como classe). Reescrever como um provider NestJS que encapsula o objeto `db` do `@prisma/orm-postgres/runtime`:

```ts
import { postgres } from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import contractJson from "../../contract.json" with { type: "json" };

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  readonly db = postgres({ contract: contractFromJson(contractJson), url: process.env.DATABASE_URL_APP });
  async onModuleInit() { /* verificar método de conexão equivalente a $connect na API nova */ }
  async onModuleDestroy() { /* verificar método de desconexão equivalente a $disconnect */ }
}
```

- Todo consumidor que hoje faz `this.prisma.<model>.<metodo>(...)` passa a fazer `this.prisma.db.<algo>` — a forma exata (provavelmente `db.orm.<model>...` ou API encadeada `db.where(...).limit(...)`) deve ser confirmada contra os typings reais do pacote instalado durante a execução, não assumida apenas pela doc.
- Os métodos `onModuleInit`/`onModuleDestroy` precisam do equivalente real de `$connect`/`$disconnect` no client novo — confirmar nos typings/documentação do pacote instalado; se não existir um equivalente direto, perguntar ao dono do projeto antes de inventar um comportamento (regra da Etapa 4 do FLUXOS).

## 6. Helpers de contexto/RLS (`with-auth-context.ts`, `with-permissions.ts`, `with-public-booking-context.ts`, `with-appointment-context.ts`, `audit.service.ts`)

Mecanismo atual: `prisma.$transaction(async (tx) => { await setSessionVar(tx, 'app.xxx', valor); return fn(tx); })`, onde `setSessionVar` roda `tx.$executeRawUnsafe(\`SET LOCAL ${name} = '${value}'\`)`.

Mudanças confirmadas na v8:
- `$transaction(async (tx) => ...)` vira `db.transaction(async (tx) => ...)`, com queries feitas via `tx.orm`/`tx.query`/`tx.execute` conforme a API nova.
- `$executeRawUnsafe`/`$executeRaw` são substituídos por `db.raw.sql` (tagged template) + `.execute(plan)`/`tx.execute(plan)`.

**Ponto crítico de segurança a verificar na prática durante a execução (não assumir só pela doc, que não cobre isso explicitamente):** `SET LOCAL` não aceita parâmetro via bind (`$1`/`${}`) em Postgres — por isso o código atual já usa `$executeRawUnsafe` com validação manual por regex do nome da variável, montando a string à mão. Se `db.raw.sql` dessa versão tentar fazer bind automático do valor interpolado em `SET LOCAL nome = ${valor}`, isso pode falhar silenciosamente ou quebrar a sintaxe SQL. Testar isso explicitamente contra um Postgres real (não só mock) antes de considerar a migração concluída; se `SET LOCAL` parametrizado não funcionar, usar `SELECT set_config('app.xxx', ${valor}, true)` (aceita bind normalmente), mantendo a mesma validação de nome de variável por regex que já existe hoje.

## 7. Reescrita das queries nos serviços

Reescrever a sintaxe de todas as chamadas listadas no levantamento (Etapa 2), convertendo o padrão de objeto de opções para a API encadeada da v8, nos arquivos:
`appointment.service.ts`, `audit.service.ts`, `auth.service.ts`, `user.service.ts`, `public-booking.service.ts`, `work-schedule.service.ts`, `service.service.ts`, `barbershop.service.ts`, `profile.service.ts`, `seed.ts`.

Pontos de atenção confirmados:
- `findUniqueOrThrow`/`findFirstOrThrow` → `.firstOrThrow()` (lança erro com código `RUNTIME.NO_ROWS`, não mais `P2025`).
- `record-not-found.ts` (`err.code === 'P2025'`) e `foreign-key-violation.ts` (`err.code === 'P2003'`) precisam ser reescritos para o novo formato de erro, baseado em `sqlState` (ex: violação de unicidade é `"23505"`; violação de FK deve ser `"23503"` por convenção do Postgres — confirmar durante a execução contra o comportamento real, não só por suposição).
- `deleteMany()` sem filtro vira `.where(all()).deleteAll()` — conferir se algum `deleteMany` do projeto roda sem filtro (consultar o levantamento da Etapa 2: `user.service.ts:143`).
- Um filtro com valor `undefined` passa a ser erro na v8 — conferir pontos onde um valor opcional pode chegar como `undefined` num `where`.
- `_count` em relações muda de forma de acesso — não identificado nenhum uso atual no levantamento, mas conferir durante a execução.

## 8. `src/seed.ts`

Não existe mais comando `prisma db seed`/wrapper equivalente na v8. Reescrever como script standalone (ex: executado via `tsx` ou `node --experimental-strip-types`), chamado manualmente pelo script `"seed"` do `package.json` (hoje `"seed": "node dist/seed"` — ajustar conforme necessário para o novo formato de execução/import do client).

## 9. Testes

- Todos os `*.spec.ts` que mockam `PrismaService` como objeto `{ user: { findUnique: vi.fn() }, ... }` + `$transaction: vi.fn()` precisam ser reescritos para mockar a nova forma de chamada (`db.transaction`, API encadeada).
- `test/app.e2e-spec.ts`: confirmar que `PrismaService` continua injetável no Nest DI com o novo formato; ajustar apenas o necessário para a inicialização não quebrar.

## 10. `render.yaml` e deploy

Atualizar `buildCommand`:
- `npx prisma generate` (comando antigo) deixa de existir/mudar de nome — substituir pela sequência `prisma contract emit` (gera o `contract.json` consumido pelo client) e demais passos da seção 4, adaptados para rodar no build do Render.
- Trocar toda referência a `--config api/prisma7.config.ts` por `--config api/prisma.config.ts`.
- Confirmar se `prisma migrate deploy` tem equivalente direto (`prisma db migrate`, conforme seção 4) e ajustar.

## 11. `DIRETRIZES.md`

Após a migração funcionar e os testes passarem, atualizar a seção de stack:
- `ORM: Prisma 8 (versão estável).` — linha simplificada, sem comentário de versão excluída (conforme já alinhado com o dono do projeto).
- `Conexão com o banco: cliente nativo do Prisma 8 (@prisma/orm-postgres), sem driver adapter (padrão descontinuado na v8).` — já que `@prisma/adapter-pg` deixa de existir/ser usado.

## 12. Validação final (vai para a Etapa 5, não é parte da execução em si)

- `npx tsc --noEmit`, `npx oxlint --type-aware src/ test/`, `npx vitest run` (toda a suíte, 127 testes hoje) devem passar.
- Testar manualmente (ou via teste automatizado novo, se necessário) que o RLS continua bloqueando acesso sem permissão — é o ponto mais crítico de regressão de segurança desta migração.
- `npm audit` deve confirmar 0 vulnerabilidades (objetivo original: eliminar o `mysql2` via `prisma` v7).

## Observação sobre incerteza

Vários detalhes exatos de sintaxe (nomes de métodos, forma exata de `postgres()`, `$connect`/`$disconnect` equivalente) vêm de documentação lida durante a Etapa 2 e podem não bater 100% com o pacote realmente instalado (é uma versão muito recente, de dezembro/2026). Durante a Etapa 4, antes de aplicar qualquer reescrita em massa, confirmar a API real contra os typings do pacote instalado (`node_modules/@prisma/orm-postgres/**/*.d.ts`) e contra testes concretos rodando — não assumir cegamente o que está escrito aqui se o pacote real divergir. Qualquer divergência relevante deve ser levada ao dono do projeto antes de prosseguir, conforme a regra da Etapa 4 do FLUXOS.md.
