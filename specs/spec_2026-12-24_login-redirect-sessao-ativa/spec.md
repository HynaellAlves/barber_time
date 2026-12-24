# Spec: Redirecionar usuário já autenticado para fora de /login

## Objetivo

Quando um usuário que já possui uma sessão ativa e válida acessa a rota `/login`,
ele deve ser redirecionado automaticamente para a tela correta (`/admin` ou
`/barber`, conforme suas permissões), em vez de ver o formulário de login
novamente.

## Necessidade

Hoje `/login` é um client component puro. Ele nunca verifica se já existe um
token de sessão válido: mesmo um usuário já logado, ao navegar ou ser levado
de volta para `/login`, vê o formulário normalmente e precisaria logar de
novo. Isso não é uma falha de segurança (a RLS e as permissões continuam
valendo em qualquer rota protegida), é uma lacuna de UX.

## Decisão de abordagem

A verificação será feita **server-side**, reaproveitando o mesmo mecanismo já
usado por `AuthGate.tsx` para proteger as rotas do `(shell)`:

- O cookie `token` (HttpOnly, já setado por `POST /api/auth/login`) é lido no
  servidor via `cookies()`.
- Se existir, chama `GET {API_URL}/auth/me` com esse token no header
  `Authorization: Bearer`.
- Se a resposta for válida (200), decide o destino pelas mesmas permissões já
  usadas hoje no `handleSubmit` do formulário (`home.admin` → `/admin`,
  `home.barber` → `/barber`, senão `/admin`) e redireciona com `redirect(...)`
  do Next, antes de qualquer HTML do formulário ser enviado — sem "flash" de
  tela.
- Se não houver cookie, ou a resposta não for válida (401/erro), a página
  renderiza o formulário de login normalmente.

Isso exige dividir `web/app/login/page.tsx`:
- `page.tsx` passa a ser um **server component**: faz a checagem acima, e
  quando não há sessão válida, renderiza o fundo decorativo (ícones, gradiente
  diagonal) e um novo componente de formulário.
- A lógica atual do formulário (estado, handlers, inputs, `useRouter`) é
  extraída para um novo **client component** (`LoginForm.tsx`), sem nenhuma
  mudança de comportamento em relação ao que já existe hoje — exceto pela
  padronização dos campos descrita abaixo.
- Os campos de email e senha, hoje `<input>` crus com classes escritas na mão
  (duplicando inclusive o toggle de mostrar/ocultar senha), passam a usar os
  componentes já existentes do design system: `InputEmail` e `InputSenha`
  (`web/app/components/Input.tsx`). Isso alinha a tela de login ao mesmo
  padrão usado no resto do projeto, sem alterar o comportamento percebido
  pelo usuário (mesmo toggle de senha, mesma validação `required`).

## Fora de escopo

- Qualquer mudança no mecanismo de autenticação, cookie, ou backend
  (`/auth/login`, `/auth/me`) — reaproveitados como já existem.
- Qualquer mudança visual na tela de login (fundo, fonte, cores) — já
  entregues na spec da landing page.
- Comportamento de outras rotas públicas.

## Pontos afetados

- `web/app/login/page.tsx` — vira server component.
- `web/app/login/LoginForm.tsx` (novo) — client component com o formulário,
  usando `InputEmail`/`InputSenha` do design system.

## Pontos em aberto para a Etapa 2

- Confirmar tratamento de erro de rede ao chamar `/auth/me` a partir do
  server component (ex.: API fora do ar) — deve cair no caminho "sem sessão
  válida" e mostrar o formulário, nunca quebrar a página.
- Decidir se o teste automatizado cobre só a lógica de decisão de destino, ou
  também simula a leitura de cookie (ver convenções de teste já usadas em
  `AuthGate.test.tsx`).
