# Spec — SSR dos dados iniciais do shell administrativo

Data: 2026-12-19

## Objetivo

Eliminar o fetch client-side redundante de `/auth/me` e `/api/barbearias` que acontece logo após o primeiro carregamento do shell administrativo, aproveitando dados que o servidor já busca (ou pode buscar) durante o render do layout.

## Necessidade

A UI do painel administrativo mistura server-side e client-side de forma que gera round-trips desnecessários ao banco (hoje lento): o `AuthGate` (`web/app/(shell)/layout.tsx`), que roda no servidor a cada entrada no grupo `(shell)` (login ou reload completo), já faz `fetch` para `/auth/me` no backend, mas descarta a resposta — usa só o status HTTP pra decidir se redireciona pro login. O HTML enviado ao navegador chega com `MeProvider me={null}` e `BarbeariasProvider barbeariasDados={null}`.

Depois que o JS hidrata no navegador, `useMe()` e (em sequência, pois depende da permissão de `me`) `useBarbearias()` disparam fetches próprios para repopular os mesmos dados — dois round-trips sequenciais ao banco, só visíveis ao usuário depois que a página já carregou. Isso causa o efeito de "pop"/drop de elementos na tela (ex.: o card totalizador de barbearias no painel inicial, que só aparece quando `barbeariasDados` deixa de ser `null`), mais perceptível com o banco lento.

## Pontos afetados

- `web/app/(shell)/layout.tsx` (`AuthGate`): hoje descarta o corpo da resposta de `/auth/me`.
- `web/app/(shell)/contexts/MeContext.tsx`: recebe `me`/`atualizadoEm` do layout; hoje sempre `null`/`null`.
- `web/app/(shell)/contexts/BarbeariasContext.tsx`: recebe `barbeariasDados`/`atualizadoEm` do layout; hoje sempre `null`/`null`; seu fetch client-side (`useBarbearias`) só é ativado depois que `me.permissoes` existe, criando uma cadeia (`me` → `barbearias`) em vez de busca paralela.
- Qualquer tela que dependa de `useMe()`/`useBarbearias()` no primeiro render (ex.: `PainelInicial.tsx`, que hoje só mostra o card de totalizador quando `barbeariasDados` para de ser `null`) se beneficia indiretamente, sem precisar de alteração própria.

## Métodos levantados (amplo, sem detalhe técnico)

- Fazer o `AuthGate` aproveitar a resposta de `/auth/me` que já busca (parsear o corpo, não só o status) e repassar como dado inicial real para `MeProvider`.
- Buscar `/api/barbearias` também no servidor, em paralelo ao `/auth/me` (ou condicionado à permissão que vem dele), e repassar como dado inicial real para `BarbeariasProvider`.
- Manter o mecanismo de cache/TTL/invalidação cross-tab client-side como está — essa mudança só afeta o valor inicial passado aos providers, não o comportamento de atualização posterior.
- Sem migração de telas, sem mudança de contrato dos hooks (`useMe()`/`useBarbearias()` continuam retornando o mesmo formato) — é uma correção isolada no ponto em que os dados entram nos contexts.

## Fora de escopo

- Qualquer alteração no backend (NestJS) ou nos endpoints existentes.
- Paginação/filtros de auditoria (DT-2/DT-3) ou sincronização entre usuários diferentes (DT-6) — não relacionados a esta demanda.
- Mudança no mecanismo de cache/TTL em si (`criarContextoComCache`), só no que é passado como estado inicial.
