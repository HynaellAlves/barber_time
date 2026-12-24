# Spec — Upgrade do Prisma 7 para Prisma 8

Data: 2026-12-24

## Ideia central

Atualizar o ORM do backend de Prisma 7 (`^7.10.1`) para a versão 8 estável (`8.0.1` no momento desta spec), já que a v8 deixou de ser release candidate.

## Objetivo

Sair da versão 7 do Prisma, eliminando a vulnerabilidade alta conhecida no `mysql2` (dependência transitiva da CLI do Prisma, sem correção disponível enquanto o projeto estiver preso à v7), e manter o ORM atualizado em relação ao upstream.

## Necessidade

- GitHub Dependabot reporta 1 vulnerabilidade alta (`mysql2` via `prisma`, SQL injection — GHSA-f763-mv98-7rv9), sem correção disponível na v7; o único fix publicado exige subir para `prisma@8.0.1`.
- A trava anterior em `DIRETRIZES.md` ("v8 ainda é release candidate") ficou obsoleta — a v8 já é a versão `latest` estável no npm.

## Pontos afetados

- `api/package.json` e lockfile — versão de `prisma` e `@prisma/client` (e dependências relacionadas, como `@prisma/adapter-pg`, se exigirem bump).
- `api/prisma7.config.ts` — nome sugere acoplamento explícito à v7; pode precisar ser renomeado/ajustado conforme a convenção de config do Prisma 8.
- `api/src/**` — qualquer uso do client/API do Prisma que tenha sido afetado por breaking changes entre v7 e v8.
- Migrations existentes em `api/prisma/migrations/` — devem continuar aplicáveis sem alteração (upgrade de ORM não deve exigir nova migration de schema).
- `DIRETRIZES.md` — atualizar a linha do ORM para refletir Prisma 8 como versão aceita, e simplificar o texto (remover a justificativa textual de versão excluída, por pedido do dono do projeto — o arquivo deve declarar a versão aceita, não documentar exclusões com razões que podem ficar desatualizadas).

## Escopo confirmado

- Upgrade completo para a versão 8.x estável mais recente disponível no momento da execução (Etapa 4), seguindo o guia oficial de migração do Prisma.
- Caso surjam breaking changes relevantes durante o detalhamento técnico (Etapa 2), serão explicitados no `plan.md` antes da execução.
- Fora de escopo: qualquer mudança de modelo de dados (`schema.prisma`) não exigida pela migração de versão em si.
