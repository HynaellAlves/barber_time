# Plano — Estrutura inicial do monorepo (web + api)

Data de criação: 2026-12-10

## Escolhas confirmadas

- Next.js: TypeScript, App Router, Tailwind CSS, ESLint, Turbopack (configuração padrão recomendada do `create-next-app`).
- NestJS: scaffolding padrão do `@nestjs/cli`, gerenciador de pacotes npm.

## Passos de execução

1. **Criar `web/` (Next.js 16)**
   - Rodar na raiz do projeto: `npx create-next-app@latest web --typescript --app --tailwind --eslint --turbopack --use-npm`
   - O comando cria a pasta `web/` com `package.json` próprio.

2. **Criar `api/` (NestJS)**
   - Rodar na raiz do projeto: `npx @nestjs/cli new api --package-manager npm --skip-git`
   - O comando cria a pasta `api/` com `package.json` próprio.
   - Flag `--skip-git` evita que o Nest CLI inicialize um repositório git dentro de `api/` (o monorepo usa um único `.git` na raiz).

3. **Criar/ajustar `package.json` da raiz**
   - Adicionar campo `"private": true` (obrigatório para workspaces).
   - Adicionar campo `"workspaces": ["web", "api"]`.
   - Adicionar `concurrently` como dependência de desenvolvimento da raiz.
   - Adicionar scripts agregados na raiz:
     - `dev`: roda `web` e `api` em paralelo via `concurrently`.
     - `build`: builda `web` e `api` (via `--workspaces` do npm).
     - `test`: roda os testes de `web` e `api` (via `--workspaces` do npm).
     - `lint`: roda lint de `web` e `api` (via `--workspaces` do npm).
   - Nenhuma dependência de `web` ou `api` deve constar no `package.json` raiz.

4. **Instalação**
   - Rodar `npm install` na raiz, para o npm linkar os workspaces (gera o `node_modules` raiz compartilhado).

5. **Ajustes finais**
   - Atualizar o `.gitignore` raiz para cobrir artefatos de build específicos do Next (`.next/`) e do Nest (`dist/`), além dos já existentes (`node_modules/`, `.env`, etc.).
   - Conferir que não existe `.git` dentro de `web/` ou `api/`.

## Critério de conclusão

- `npm install` roda sem erros na raiz.
- `web/` e `api/` têm `package.json` próprios e isolados.
- `package.json` da raiz não contém dependências de `web`/`api`.
- Scripts `dev`, `build`, `test` e `lint` da raiz funcionam, delegando para os dois workspaces.
