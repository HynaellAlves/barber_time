# Spec — Login com sessão e proteção de rotas

Data de criação: 2026-12-12

## Objetivo

Exigir login para acessar o sistema: a rota `/` do painel web só deve ser acessível a quem está autenticado, e a API passa a exigir um JWT válido nas rotas que hoje estão abertas (`/barbearias`, `/users`).

## Necessidade

Até agora qualquer pessoa com a URL da API ou do painel conseguia criar/listar barbearias e usuários sem autenticação. Isso não é mais aceitável a partir desta demanda: o acesso ao painel e às rotas administrativas deve ser restrito a usuários autenticados.

## Decisões confirmadas com o dono do projeto

- Sessão guardada via **cookie HttpOnly** (não `localStorage`), para reduzir exposição a XSS.
- A **API (Nest) passa a exigir JWT** nas rotas `/barbearias` e `/users` (além de continuar emitindo o token em `/auth/login`, que permanece pública).
- Usuário sem sessão válida que acessar `/` no web é **redirecionado para `/login`**.

## Métodos (visão ampla, sem detalhamento técnico)

1. Criar uma tela de login no `web` (`/login`) com formulário de email/senha.
2. O login no `web` chama a API via uma Route Handler própria, que recebe o JWT da API e o grava num cookie HttpOnly na resposta ao navegador.
3. Adicionar um mecanismo de proteção de rota no `web` que verifica a presença/validade do cookie antes de liberar `/` (e futuramente outras rotas do painel), redirecionando para `/login` quando ausente.
4. Adicionar um Guard de autenticação na API (Nest) que valida o JWT (via header `Authorization: Bearer`) e bloqueia `/barbearias` e `/users` para quem não o enviar.
5. Como a API agora exige o token, as Route Handlers do `web` que fazem proxy para `/barbearias` e `/users` passam a reenviar o JWT (lido do cookie) no header `Authorization` da chamada à API.
6. Adicionar uma forma de logout (ao menos limpar o cookie).

## Fora de escopo nesta demanda

- Recuperação de senha, cadastro de novo usuário pela própria tela (continua só via rota administrativa já existente).
- Controle de permissões por `role` (ADMIN vs BARBEIRO) nas rotas — por ora, qualquer usuário autenticado acessa igualmente.
