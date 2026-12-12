# Spec — Integração com Firebase

Data de criação: 2026-12-11

## Objetivo

Integrar o Firebase ao projeto para dois fins:

- **Banco de dados:** uso do Firebase Realtime Database.
- **Hospedagem:** `web` (Next.js) no Firebase Hosting; `api` (NestJS) no Cloud Run.

## Necessidade

O projeto vai rodar e persistir dados no ecossistema Firebase/Google Cloud. É necessário incluir os SDKs do Firebase em cada workspace, configurar credenciais de forma segura e preparar a base de configuração de deploy.

## Pontos afetados

- `web/`: Firebase Client SDK, para acesso ao Realtime Database (e, se necessário, outros serviços do client) a partir do frontend.
- `api/`: Firebase Admin SDK, para acesso privilegiado ao Realtime Database a partir do backend.
- Variáveis de ambiente (`.env` de cada workspace): credenciais do Firebase.
- Configuração de deploy: `firebase.json` / `.firebaserc` (Hosting do `web`) e Dockerfile (Cloud Run do `api`) — detalhamento técnico na etapa seguinte.
- [DIRETRIZES.md](../../DIRETRIZES.md): inclusão do Firebase como stack aceita no projeto.

## Stacks envolvidas

- Firebase Realtime Database.
- Firebase Hosting (para `web`).
- Google Cloud Run (para `api`).
- Firebase SDK (Client, em `web`) e Firebase Admin SDK (em `api`).
