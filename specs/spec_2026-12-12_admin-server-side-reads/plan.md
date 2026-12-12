# Plano técnico — Leitura server-side nas páginas do admin

Data: 2026-12-12

## Padrão adotado

Cada página passa a ser um Server Component (`page.tsx` sem `"use client"`) que:
1. Lê o cookie `token` via `cookies()` (`next/headers`).
2. Se não houver token, usa `redirect("/login")` (`next/navigation`).
3. Faz `fetch` direto para a API Nest (`${process.env.NEXT_PUBLIC_API_URL}/...`) com `Authorization: Bearer <token>` e `cache: "no-store"` (dado autenticado por requisição, não deve cachear entre usuários).
4. Se a API responder 401, também `redirect("/login")`.
5. Passa os dados já carregados como props para um componente client menor, responsável só pela parte interativa (formulário/modal). Esse client component usa `router.refresh()` após criar um registro, para que o Server Component re-busque e re-renderize a lista atualizada — não guarda mais a lista em estado local.

## Arquivos alterados/criados

### 1. `web/app/(shell)/admin/barbearias/page.tsx`
- Vira Server Component: busca a lista de barbearias no servidor, renderiza cabeçalho + lista.
- Extrai o formulário de criação para um novo componente client.

### 2. `web/app/(shell)/admin/barbearias/CriarBarbeariaForm.tsx` (novo)
- Client component com o `<form>` de criar barbearia, estado `nome`/`erro`, `fetch("/api/barbearias", { method: "POST" })` (mantido como está) e `router.refresh()` no sucesso em vez de recarregar a lista localmente.

### 3. `web/app/(shell)/admin/usuarios/page.tsx`
- Vira Server Component: busca `users` e `barbearias` no servidor (duas chamadas), renderiza cabeçalho, os 3 `StatCard` (cálculo de totais feito a partir dos dados vindos do servidor) e a tabela.
- Extrai o botão "+ Novo usuário" + modal + formulário para um novo componente client, repassando `barbearias` como prop (necessário para o `<select>` de barbearia quando o cargo é Barbeiro).

### 4. `web/app/(shell)/admin/usuarios/NovoUsuarioModal.tsx` (novo)
- Client component com todo o estado do formulário (`userNome`, `userRole`, etc.), o botão que abre o modal, e `fetch("/api/users", { method: "POST" })` (mantido como está). Usa `router.refresh()` no sucesso em vez de `carregarUsers()`.

### 5. `web/app/(shell)/layout.tsx`
- Vira Server Component: lê o cookie, busca `${API_URL}/auth/me` no servidor (com `redirect("/login")` se não houver token ou a API retornar 401), e passa `me` como prop para um novo componente client que contém toda a lógica atual (nav, menu de conta, toggle de tema, click-outside).

### 6. `web/app/(shell)/ShellChrome.tsx` (novo)
- Client component com o conteúdo atual de `(shell)/layout.tsx` (estado de menu, tema, listeners, markup do header flutuante/nav/dropdown), recebendo `me: { nome: string; email: string } | null` como prop em vez de buscar via `fetch("/api/auth/me")`.

### 7. Rotas de proxy — remover o que não é mais usado
- `web/app/api/barbearias/route.ts`: remover o export `GET` (mantém `POST`).
- `web/app/api/users/route.ts`: remover o export `GET` (mantém `POST`).
- `web/app/api/auth/me/route.ts`: apagar o arquivo (não é mais chamado por nenhum client).

### 8. `web/app/(shell)/admin/page.tsx`
- Sem alteração: já é Server Component e não busca dados hoje.

## Observação sobre proteção de rota

O `proxy.ts` atual só protege a rota `/` (`matcher: ["/"]`), não `/admin/*`. Hoje a proteção de `/admin/*` depende só do tratamento de 401 no client. Com a migração, o próprio Server Component passa a redirecionar para `/login` quando não há token válido, cobrindo esse ponto sem precisar alterar o `proxy.ts` — não é necessário mexer nele nesta demanda.

## Fora de escopo (confirmado na spec)
- Server Actions.
- Qualquer mudança nas rotas de login/logout.
- Mudança no `proxy.ts`.
