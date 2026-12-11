# Spec — Estrutura inicial do monorepo (web + api)

Data de criação: 2026-12-10

## Objetivo

Estruturar o projeto como monorepo usando npm workspaces, com duas pastas principais na raiz:

- `web` — aplicação frontend em Next.js 16.
- `api` — aplicação backend em NestJS.

Cada workspace deve ter seu próprio `package.json`, carregando apenas as dependências que lhe pertencem. O `package.json` da raiz não deve carregar nenhuma dependência dos workspaces, apenas as suas próprias (ferramentas de orquestração, como `concurrently`, e scripts que afetam ambos os workspaces, como testes agregados).

## Necessidade

O projeto ainda não possui nenhuma estrutura de código. É necessário criar a base do monorepo para que o desenvolvimento do frontend e do backend possa começar, já isolando as dependências de cada parte e padronizando scripts que operam sobre o projeto como um todo.

## Pontos afetados

- Raiz do projeto: criação/ajuste do `package.json` raiz, com o campo `workspaces` apontando para `web` e `api`.
- Pasta `web/`: aplicação Next.js 16, criada via comando oficial de scaffolding (`create-next-app`).
- Pasta `api/`: aplicação NestJS (versão mais recente estável compatível com Node.js 24), criada via comando oficial de scaffolding (`@nestjs/cli new`).

## Stacks envolvidas

- Runtime: Node.js 24.
- Frontend: Next.js 16.
- Backend: NestJS (versão mais recente estável compatível com Node.js 24).
- Gerenciador de pacotes: npm (com npm workspaces).

Conforme definido no [DIRETRIZES.md](../../DIRETRIZES.md).
