# Relatório de Validação — Integração com Firebase

Data: 2026-12-11

## Aderência ao plano

Tudo o que foi executado segue o definido em [plan.md](plan.md), sem desvios.

- `web`: `firebase@13.5.0` instalado, `web/lib/firebase.ts` criado, variáveis `NEXT_PUBLIC_FIREBASE_*` com placeholder em `.env`/`.env.example`.
- `api`: `firebase-admin@14.6.0` instalado, `FirebaseService`/`FirebaseModule` criados e registrados em `app.module.ts`, variáveis `FIREBASE_*` com placeholder em `.env`/`.env.example`.
- Hospedagem: `firebase-tools@15.39.0` na raiz; `.firebaserc`, `firebase.json` e `database.rules.json` (regras padrão bloqueando leitura/escrita pública) criados na raiz; `api/Dockerfile` e `api/.dockerignore` criados para Cloud Run.
- [DIRETRIZES.md](../../DIRETRIZES.md) atualizado com as novas stacks (Firebase Realtime Database, Hosting, Cloud Run, SDKs).

## Testes e build

- `api`: build (`nest build`) e suíte de testes passando (1 arquivo, 1 teste).
- `web`: build (`next build`) concluído com sucesso.
- Smoke test manual: `api` iniciada com credenciais placeholder do Firebase — a aplicação sobe normalmente, registrando apenas um aviso (`WARN`) de que o Admin SDK não foi inicializado, sem quebrar o boot. Confirma que o tratamento de erro (try/catch) da Etapa 4 funciona como esperado.

## Segurança e vulnerabilidades de dependências

`npm audit` encontrou 13 vulnerabilidades (12 moderate, 1 high), todas na árvore de dependências do `firebase-tools` (CLI de deploy, dependência de desenvolvimento — não entra no código de produção de `web` nem `api`).

Decisão do dono do projeto: manter como está por agora, já que o CLI ainda não foi usado para nenhum deploy real e as alternativas (downgrade do `firebase-tools` ou overrides nas dependências internas do CLI) trazem risco de quebrar o próprio CLI. Ponto registrado para revisão futura, antes de qualquer deploy real via `firebase-tools`.

## Conclusão

Critérios de conclusão do plano atendidos: SDKs instalados e inicializados (client e admin), variáveis de ambiente com placeholder nos dois workspaces, arquivos de configuração de deploy (Hosting e Cloud Run) criados, nenhuma credencial real commitada, `DIRETRIZES.md` atualizado. Vulnerabilidades conhecidas documentadas e aceitas explicitamente pelo dono do projeto.
