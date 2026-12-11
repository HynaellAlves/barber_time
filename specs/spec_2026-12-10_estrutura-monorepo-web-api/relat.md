# Relatório de Validação — Estrutura inicial do monorepo (web + api)

Data: 2026-12-11

## Aderência ao plano

O que foi executado segue exatamente o definido em [plan.md](plan.md), com um ajuste adicional pedido explicitamente pelo dono do projeto fora do escopo original: tratamento das vulnerabilidades de dependência encontradas durante a validação, usando `overrides` no `package.json` raiz.

- `web/` criado via `create-next-app` com TypeScript, App Router, Tailwind CSS, ESLint e Turbopack — versão instalada: Next.js 16.5.1 / React 19.3.1.
- `api/` criado via `@nestjs/cli new --skip-git` — versão instalada: `@nestjs/core` ^12.0.1 (NestJS 12, mais recente estável compatível com Node 24 no momento da execução).
- Nenhum `.git` aninhado em `web/` ou `api/`.
- `package.json` raiz com `workspaces: ["web", "api"]`, `concurrently` como dependência de dev, e scripts agregados `dev`, `build`, `test`, `lint`. Nenhuma dependência de `web`/`api` presente na raiz.
- `.gitignore` atualizado com `web/.next/`, `api/dist/` e `coverage/`.

## Testes

- `api`: 1 suíte de teste, 1 teste, todos passando (vitest).
- `web`: sem suíte de testes configurada (padrão do `create-next-app`, fora do escopo desta demanda).

## Segurança e vulnerabilidades de dependências

Na primeira instalação, `npm audit` apontou 7 vulnerabilidades (4 low, 1 moderate, 2 high), todas na cadeia de devDependencies do `@nestjs/cli` → `@nestjs/mau` (`minimatch`, `tmp`, `undici`). Nenhuma delas afetava dependências de produção/runtime.

Ação tomada (autorizada explicitamente pelo dono do projeto):

1. `npm audit fix --force` — corrigiu `undici`, rebaixou `@nestjs/mau` para `0.0.6` (breaking change aceito, ferramenta de dev apenas).
2. Adição de `overrides` no `package.json` raiz para forçar `minimatch@^11.0.12` e `tmp@^0.2.7` em toda a árvore de dependências, resolvendo os itens restantes.
3. Reinstalação limpa (`node_modules` e `package-lock.json` removidos e reinstalados) para garantir que os overrides fossem aplicados de fato.

Resultado final: `npm audit` reporta **0 vulnerabilidades**.

## Ponto observado (não bloqueante)

O `eslint-config-next` 16.5.1 resolve uma versão transitiva de `eslint@9.39.5` (marcada como "no longer supported" pelo próprio eslint) através de seus plugins internos, mesmo com `eslint@^10` definido como dependência direta do `web`. Isso é um comportamento do próprio pacote `eslint-config-next`, não foi introduzido por nenhuma ação desta demanda, e não impede o lint de funcionar. Registrado aqui para acompanhamento futuro, sem ação necessária agora.

## Conclusão

Critérios de conclusão do plano atendidos. Estrutura do monorepo criada, isolada por workspace, instalação limpa e sem vulnerabilidades conhecidas.
