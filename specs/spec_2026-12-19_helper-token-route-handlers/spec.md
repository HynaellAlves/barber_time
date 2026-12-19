# Spec — Helper compartilhado de checagem de token nos route handlers

Data: 2026-12-19

## Objetivo

Eliminar a duplicação da checagem de token/401 repetida em todos os route handlers (`app/api/**/route.ts`) do Next, centralizando num único helper.

## Necessidade

Cada route handler (exceto `login`, que não exige token, e `logout`, que trata o token como opcional) repete o mesmo bloco:

```ts
const token = (await cookies()).get("token")?.value;
if (!token) {
  return Response.json({ message: "Não autenticado." }, { status: 401 });
}
```

Isso aparece em 16 handlers HTTP, espalhados por 11 arquivos (`auditoria`, `auth/me`, `barbearias` e `barbearias/[id]`, `perfis` e suas sub-rotas de permissões, `users` e suas sub-rotas de desativar/reativar/[id]). `AuthGate` (que protege as páginas do admin) não serve pra isso — route handlers não passam por layout, é um mecanismo totalmente diferente (retorna `Response`, não JSX). Duplicar essa checagem em 11 lugares significa: qualquer mudança na mensagem, no status ou na lógica de extração do token precisa ser replicada manualmente em todos — risco de inconsistência e esquecimento.

## Pontos afetados

- Os 11 arquivos `route.ts` listados acima (16 handlers).
- Nenhuma mudança de comportamento HTTP observável: a resposta 401 continua idêntica (mesma mensagem, mesmo status) pra quem chama essas rotas.
- `login/route.ts` e `logout/route.ts` não mudam (não seguem esse padrão).

## Métodos levantados (amplo, sem detalhe técnico)

**Método escolhido**: o projeto já tem um Middleware (`web/proxy.ts`), hoje restrito à rota `"/"` (matcher `["/"]`), que redireciona pro login se não houver token. Em vez de um helper repetido em cada route handler, expandimos o `matcher` desse Middleware pra cobrir também `/api/*` (exceto `login`, que não exige token, e `logout`, que trata o token como opcional). A checagem passa a rodar uma única vez, antes de qualquer route handler ser executado — e os 16 handlers deixam de precisar checar presença de token, só continuam lendo o cookie pra montar o header `Authorization` de repasse. Pra rotas de API, a resposta de bloqueio é um JSON 401 (não redirect, já que quem chama é `fetch`/`apiFetch`, não navegação de página); pra `"/"`, o comportamento de redirect existente não muda.

- Alternativa descartada: função utilitária compartilhada chamada individualmente por cada route handler — resolveria a duplicação de código, mas não a de execução (ainda seria 16 chamadas em 16 lugares). O Middleware resolve na raiz, com menos pontos de falha.
- Não centralizar o restante do código de cada handler (o `fetch` de repasse pra API, com método/corpo/query variáveis por rota) — isso é específico de cada rota e misturar aumentaria complexidade sem necessidade agora; fica só a checagem de token isolada.

## Fora de escopo

- Qualquer mudança de comportamento no backend NestJS.
- `AuthGate`/páginas do admin (já tratado em demanda anterior; o Middleware não substitui o `AuthGate`, que também valida o token contra o backend e busca dados reais — aqui só tratamos a presença do cookie).
- Centralizar o fetch de repasse em si (método, corpo, query) — fica pra uma dívida/demanda futura, se fizer sentido.
