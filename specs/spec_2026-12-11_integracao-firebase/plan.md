# Plano — Integração com Firebase

Data de criação: 2026-12-11

## Decisões confirmadas

- Banco de dados: Firebase Realtime Database.
- Hospedagem: `web` no Firebase Hosting (suporte nativo a frameworks, detecta Next.js); `api` no Cloud Run via Docker.
- Credenciais: placeholders nos `.env`, a serem preenchidos manualmente pelo dono do projeto depois.
- Deploy real (`firebase deploy`, `gcloud run deploy`) fora do escopo desta demanda — só a estrutura é preparada.

## Passos de execução

### 1. `web/` — Firebase Client SDK

- Instalar dependência: `npm install firebase --workspace=web`.
- Criar `web/lib/firebase.ts`, inicializando o app Firebase e exportando a referência do Realtime Database.
- Adicionar ao `web/.env` e `web/.env.example` (prefixo `NEXT_PUBLIC_` obrigatório para o client SDK):
  - `NEXT_PUBLIC_FIREBASE_API_KEY`
  - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
  - `NEXT_PUBLIC_FIREBASE_DATABASE_URL`
  - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
  - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
  - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
  - `NEXT_PUBLIC_FIREBASE_APP_ID`
  - Todos com valor placeholder (`"SEU_VALOR_AQUI"`).

### 2. `api/` — Firebase Admin SDK

- Instalar dependência: `npm install firebase-admin --workspace=api`.
- Criar `api/src/firebase/firebase.module.ts` e `api/src/firebase/firebase.service.ts`, inicializando o Admin SDK com credenciais de conta de serviço e expondo a referência do Realtime Database como provider do Nest.
- Adicionar ao `api/.env` e `api/.env.example`:
  - `FIREBASE_PROJECT_ID`
  - `FIREBASE_DATABASE_URL`
  - `FIREBASE_CLIENT_EMAIL`
  - `FIREBASE_PRIVATE_KEY`
  - Todos com valor placeholder.
- Registrar o `FirebaseModule` no `app.module.ts`.

### 3. Hospedagem — Hosting (`web`)

- Adicionar `firebase-tools` como devDependency na raiz: `npm install -D firebase-tools`.
- Criar `.firebaserc` na raiz com placeholder de `projectId`.
- Criar `firebase.json` na raiz, configurando Hosting para o framework Next.js dentro de `web/`.

### 4. Hospedagem — Cloud Run (`api`)

- Criar `api/Dockerfile` (multi-stage: build e runtime), expondo a porta via variável `PORT` (padrão 3001, já definida).
- Criar `api/.dockerignore` (ignorando `node_modules`, `.env`, `dist`, etc.).

### 5. Diretrizes

- Atualizar [DIRETRIZES.md](../../DIRETRIZES.md), adicionando Firebase Realtime Database, Firebase Hosting, Cloud Run e os SDKs (`firebase`, `firebase-admin`, `firebase-tools`) à lista de stacks aceitas.

## Critério de conclusão

- `web` e `api` têm os SDKs do Firebase instalados e um ponto de inicialização criado.
- `.env`/`.env.example` de ambos os workspaces contêm as variáveis necessárias, com placeholders.
- Arquivos de configuração de deploy (`firebase.json`, `.firebaserc`, `Dockerfile`) existem e são coerentes com a estrutura do projeto.
- Nenhuma credencial real é commitada.
- `DIRETRIZES.md` atualizado com as novas stacks.
