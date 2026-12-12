# Relatório de Validação — Migração do Firebase para Vercel + Render + Prisma

Data: 2026-12-11

## Aderência ao plano

O que foi executado segue o plano, com um desvio técnico ocorrido e corrigido durante a execução, autorizado explicitamente pelo dono do projeto:

- A instalação inicial do Prisma trouxe a versão 8 (release candidate), com estrutura diferente da planejada (`contract.prisma`, `prisma.config.ts`, pastas de "skills" de IA) e que sobrescreveu o `api/.env.example`. Identificado, reportado e revertido — reinstalado **Prisma 7.10.1 (estável)**, com a estrutura tradicional (`prisma/schema.prisma`), conforme decisão do dono do projeto.
- `dotenv` precisou ser instalado manualmente como dependência do `api` (necessário para `prisma7.config.ts`), também autorizado explicitamente.

Fora isso, nenhum desvio do plano:

- Firebase removido por completo: dependências (`firebase`, `firebase-admin`, `firebase-tools`), arquivos (`web/lib/firebase.ts`, `api/src/firebase/`, `firebase.json`, `.firebaserc`, `database.rules.json`, `api/Dockerfile`, `api/.dockerignore`), e variáveis de ambiente (`NEXT_PUBLIC_FIREBASE_*`, `FIREBASE_*`) em `.env`/`.env.example` dos dois workspaces.
- Prisma 7 instalado e inicializado no `api`, com `prisma/schema.prisma` (datasource PostgreSQL) e `DATABASE_URL` com placeholder em `.env`/`.env.example`.
- `render.yaml` criado na raiz (Blueprint do Render), com o serviço `api` configurado para build nativo (sem Docker) respeitando a estrutura de workspaces do monorepo, e banco PostgreSQL gerenciado pelo Render.
- Nenhum arquivo de configuração extra necessário para o `web` na Vercel (confirmado: configuração via painel, Root Directory = `web`).
- [DIRETRIZES.md](../../DIRETRIZES.md) atualizado: stacks do Firebase/Cloud Run removidas, Vercel/Render/PostgreSQL/Prisma 7 adicionadas.

## Testes e build

- `api`: build (`nest build`) e suíte de testes passando (1 arquivo, 1 teste) — validado antes e depois do ajuste de vulnerabilidade.
- `web`: build (`next build`) concluído com sucesso.
- `npx prisma generate` validado, gerando o client em `api/generated/prisma` (adicionado ao `.gitignore` da raiz).
- Busca por referências residuais de "firebase" no código: nenhuma encontrada fora da pasta `specs/` (histórico).

## Segurança e vulnerabilidades de dependências

A remoção do `firebase-tools` já eliminou as 13 vulnerabilidades reportadas na demanda anterior.

Após a instalação do Prisma, `npm audit` encontrou 3 vulnerabilidades de severidade alta, na dependência `effect` (usada pelo `@prisma/config`, parte do CLI do Prisma — dev-only, não afeta o client de produção). Decisão do dono do projeto: forçar `effect@^4.2.1` via `overrides` no `package.json` raiz, mantendo o Prisma 7 estável sem downgrade. Validado após reinstalação limpa: `prisma generate`, build e testes continuam funcionando normalmente com o override aplicado.

Resultado final: **0 vulnerabilidades**.

## Conclusão

Critérios de conclusão do plano atendidos: Firebase completamente removido, Prisma 7 (estável) instalado e funcional, `render.yaml` pronto para o deploy do `api`, `DIRETRIZES.md` refletindo a nova stack, builds e testes passando, nenhuma vulnerabilidade conhecida pendente.
