# Spec — Leitura server-side nas páginas do admin

Data: 2026-12-12

## Ideia central

Migrar a busca de dados iniciais das páginas do admin (`/admin`, `/admin/barbearias`, `/admin/usuarios`) de fetch client-side (em `useEffect`) para Server Components, buscando os dados no servidor e entregando-os já prontos para a renderização.

## Objetivo

Reduzir o JS enviado ao cliente e eliminar o estado de carregamento inicial causado pelo fetch feito no navegador após a montagem do componente.

## Necessidade

Hoje as páginas do admin são componentes client (`"use client"`) que buscam dados via `/api/...` dentro de `useEffect`, resultando em:
- Tela vazia/loading no primeiro render até a resposta chegar.
- Lógica de fetch e tratamento de erro replicada no bundle do cliente.
- Leitura de dados acontecendo em uma camada que não precisa rodar no navegador.

## Pontos afetados

- `web/app/(shell)/admin/page.tsx` (Visão geral — hoje estático, sem leitura de dados ainda, mas a spec cobre a transição para o padrão caso dados venham a ser exibidos).
- `web/app/(shell)/admin/barbearias/page.tsx` — leitura da lista de barbearias.
- `web/app/(shell)/admin/usuarios/page.tsx` — leitura da lista de usuários e dos totalizadores (stat cards).
- `web/app/(shell)/layout.tsx` — leitura do usuário logado (`/auth/me`), hoje feita via `fetch` client-side.
- Rotas de proxy existentes em `web/app/api/...` — as de **leitura** (GET) deixam de ser necessárias para essas páginas; as de **mutação** (POST de criar usuário/barbearia, login, logout) permanecem como estão.

## Abordagem confirmada

1. As páginas passam a ser Server Components por padrão, lendo o cookie de sessão via `next/headers` e chamando a API Nest diretamente no servidor para os dados de leitura (GET), passando o resultado como props para os componentes client que cuidam da interação (modal de criação, tabela interativa, toggle de tema, etc.).
2. As mutações (criar usuário, criar barbearia, login, logout) continuam passando pelas rotas de proxy client (`/api/...`) como hoje — não entram no escopo desta spec.
3. Server Actions não fazem parte desta mudança.

## Fora de escopo

- Qualquer alteração em autenticação/sessão além do necessário para ler o cookie no servidor.
- Mudança de stack ou introdução de novas dependências.
