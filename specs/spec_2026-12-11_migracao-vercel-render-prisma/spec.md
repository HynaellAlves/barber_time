# Spec — Migração do Firebase para Vercel + Render + Prisma

Data de criação: 2026-12-11

## Objetivo

Remover completamente o Firebase do projeto e migrar para uma nova estratégia de hospedagem e banco de dados:

- `web` (Next.js) hospedado na **Vercel**.
- `api` (NestJS) hospedado no **Render**.
- Banco de dados: **PostgreSQL** (hospedado no Render), acessado via **Prisma** no `api`.

## Necessidade

A estratégia anterior (Firebase Hosting com frameworks + Cloud Run) exige o plano Blaze (pago) do Firebase, que não será ativado por um período indeterminado. A nova estratégia usa serviços com tier gratuito compatível com a fase atual do projeto.

## Pontos afetados

- Remoção completa de tudo relacionado ao Firebase:
  - Dependências: `firebase` (web), `firebase-admin` (api), `firebase-tools` (raiz).
  - Arquivos: `firebase.json`, `.firebaserc`, `database.rules.json` (raiz); `api/src/firebase/` (módulo e serviço); `web/lib/firebase.ts`; `api/Dockerfile` e `api/.dockerignore` (específicos do Cloud Run).
  - Variáveis de ambiente: todas as chaves `FIREBASE_*` (api) e `NEXT_PUBLIC_FIREBASE_*` (web), em `.env` e `.env.example`.
- Adição do Prisma no `api`: instalação, schema inicial, configuração de conexão com PostgreSQL.
- Preparação de configuração de deploy para Vercel (`web`) e Render (`api`) — detalhamento técnico na etapa seguinte.
- [DIRETRIZES.md](../../DIRETRIZES.md): remoção das stacks do Firebase/Cloud Run e inclusão de Vercel, Render, PostgreSQL e Prisma.

## Stacks envolvidas

- Banco de dados: PostgreSQL (hospedado no Render).
- ORM: Prisma.
- Hospedagem do frontend: Vercel.
- Hospedagem do backend: Render.
