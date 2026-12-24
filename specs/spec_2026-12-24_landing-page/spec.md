# Spec — Landing page

## Objetivo

Substituir a tela placeholder atual da rota raiz (`web/app/page.tsx`) por uma landing page de verdade, apresentando o Barber Time antes do login.

## Necessidade

Hoje `/` só mostra um título e uma frase genérica. Não há nenhuma página pensada para apresentar o produto a quem ainda não é cliente/usuário — o projeto precisa de uma porta de entrada pública que explique o que é o Barber Time antes de pedir login.

## Decisões já tomadas

- **Rota:** a landing substitui o conteúdo de `web/app/page.tsx` (rota `/`), que já é pública hoje (fora do grupo `(shell)`, sem `AuthGate`). Não precisa de nenhuma mudança de guard/roteamento — só trocar o conteúdo da página.
- **Conteúdo:** baseado na referência em `docs/refs/Barber Time — Landing page.html`, mantido como está, inclusive menções a recursos que ainda não existem no produto hoje (pagamento por Pix, múltiplas barbearias na mesma plataforma como oferta pública) — tratado como texto de marketing aspiracional, não como documentação do que já existe.
- **Implementação:** recriada com Tailwind (classes utilitárias), consistente com o resto do projeto — não reaproveita o `<style>` próprio da referência nem o HTML praticamente como está.
- **Login:** o botão de entrar/acessar aponta para `/login`, rota já existente no projeto.

## Pontos afetados

- `web/app/page.tsx` (rota `/`) — reescrita completa.
- Possivelmente `web/app/layout.tsx` ou metadata, caso a landing precise de algo que o layout root não oferece hoje (ex.: fonte diferente da usada no resto do app — a referência usa "Bricolage Grotesque" via Google Fonts, o projeto usa Geist).

## Fora de escopo

- Qualquer mudança de guard/middleware — a rota já é pública.
- Outras páginas públicas de marketing (ex.: página de preços, sobre, etc.) — não foram pedidas, só a landing em `/`.
- Funcionalidades reais de pagamento por Pix ou cadastro de novas barbearias via essa página — é só a landing, sem formulário ou integração nova.

## Pontos em aberto para a Etapa 2

- Se a fonte "Bricolage Grotesque" (usada na referência) deve ser adotada só nessa página ou também no restante do app.
- Se a landing deve ter dark mode (a referência tem `@media(prefers-color-scheme:dark)` e um `data-theme` manual) — o projeto já tem um mecanismo de tema (visto em `app/layout.tsx`, via `sessionStorage`/classe `dark` na raiz do HTML) a reaproveitar.
