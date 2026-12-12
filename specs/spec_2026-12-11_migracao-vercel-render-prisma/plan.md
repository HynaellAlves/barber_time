# Plano — Migração do Firebase para Vercel + Render + Prisma

Data de criação: 2026-12-11

## Decisões confirmadas

- Deploy do `api` no Render via **build nativo** (sem Docker).
- Deploy do `web` na **Vercel**, configurado pelo painel (Root Directory = `web`), sem arquivo de configuração extra necessário.
- Banco de dados: **PostgreSQL** no Render, acessado via **Prisma** no `api`.

## Passos de execução

### 1. Remover Firebase do `web`

- `npm uninstall firebase --workspace=web`.
- Apagar `web/lib/firebase.ts` (e a pasta `lib/` se ficar vazia).
- Remover as variáveis `NEXT_PUBLIC_FIREBASE_*` de `web/.env` e `web/.env.example`.

### 2. Remover Firebase do `api`

- `npm uninstall firebase-admin --workspace=api`.
- Apagar `api/src/firebase/` (module e service).
- Remover o import e o registro do `FirebaseModule` em `api/src/app.module.ts`.
- Remover as variáveis `FIREBASE_*` de `api/.env` e `api/.env.example`.
- Apagar `api/Dockerfile` e `api/.dockerignore` (eram específicos do Cloud Run).

### 3. Remover Firebase da raiz

- Apagar `firebase.json`, `.firebaserc`, `database.rules.json`.
- `npm uninstall firebase-tools` (raiz).

### 4. Adicionar Prisma ao `api`

- `npm install prisma --workspace=api --save-dev`.
- `npm install @prisma/client --workspace=api`.
- Rodar `npx prisma init` dentro de `api/` (gera `api/prisma/schema.prisma` com datasource PostgreSQL e adiciona `DATABASE_URL` ao `.env` do `api`).
- Deixar `DATABASE_URL` com placeholder até o banco ser criado no Render.
- Adicionar `DATABASE_URL` também em `api/.env.example`, com placeholder.
- Nenhum model é criado agora — schema fica só com o datasource/generator, sem entidades (fora do escopo desta demanda).

### 5. Preparar deploy do `api` no Render

- Criar `render.yaml` na raiz (Blueprint do Render), definindo:
  - Serviço web do `api` (Node nativo): root dir `api`, build command `npm install && npm run build`, start command `npm run start:prod`.
  - Banco de dados PostgreSQL gerenciado pelo Render.
- Nenhum arquivo de configuração extra é necessário para o `web` na Vercel (configuração via painel).

### 6. Atualizar `DIRETRIZES.md`

- Remover as linhas de stacks do Firebase Realtime Database, Firebase Hosting, Cloud Run e SDKs do Firebase.
- Adicionar: PostgreSQL (Render), Prisma, Vercel (hospedagem do `web`), Render (hospedagem do `api`).

## Critério de conclusão

- Nenhum arquivo, dependência ou variável de ambiente relacionada ao Firebase permanece no projeto.
- Prisma instalado e inicializado no `api`, com `DATABASE_URL` placeholder.
- `render.yaml` criado na raiz, descrevendo o serviço `api` e o banco PostgreSQL.
- `DIRETRIZES.md` atualizado refletindo a nova stack.
- Build e testes de `web` e `api` continuam passando após a remoção.
