# Plano — Landing page

## Arquivo alterado

Só `web/app/page.tsx` é reescrito. Nenhum outro arquivo do projeto precisa mudar — a rota `/` já é pública (fora do grupo `(shell)`, sem `AuthGate`), e o layout raiz (`web/app/layout.tsx`) já tem o mecanismo de dark mode (classe `.dark` no `<html>`, via `sessionStorage`) que a landing vai reaproveitar.

## Fonte

A referência usa "Bricolage Grotesque" (Google Fonts), diferente do Geist usado no resto do app. Pra não afetar nenhuma outra página, a fonte é carregada só dentro de `page.tsx` via `next/font/google` (gera uma classe/variável CSS local) e aplicada num `<div>` que envolve só o conteúdo da landing — o `<html>`/`<body>` do layout raiz continuam com Geist, sem mudança para o resto do app.

## Paleta e tokens

Reaproveita os tokens de marca já existentes em `app/globals.css`, sem criar nenhum novo:

| Referência            | Token do projeto                              |
| ---------------------- | ---------------------------------------------- |
| `--y` (#FFD21F)        | `brand` (#fbbf24) — próximo o suficiente, mesma família |
| `--y-deep` (#F2B900)   | `brand-strong` (#d97706)                       |
| `--ink` (#17140A)      | `zinc-900` (texto sobre fundo amarelo, fixo, sem variante dark — ver abaixo) |
| `--paper`/`--card`     | `background`/`muted-bg` (já têm variante dark)  |
| `--muted`              | `muted-foreground` (já tem variante dark)       |
| `--line`               | `border-subtle` (já tem variante dark)          |

**Hero sem dark mode:** na referência, as variáveis `--y`/`--ink` não mudam no tema escuro — o cabeçalho amarelo com texto escuro é igual nos dois temas. A landing reproduz isso: a seção do hero usa `bg-brand`/`text-zinc-900` fixos, sem `dark:`. Só as seções abaixo do hero (como funciona, features, CTA final, footer) usam os tokens com variante dark (`bg-background dark:…` etc., já resolvido automaticamente pelos tokens do `globals.css`).

## Estrutura da página (`web/app/page.tsx`)

Server Component único, sem necessidade de `"use client"` (nenhuma interatividade além de âncoras `#como-funciona`/`#contato`, que são HTML puro).

1. **Header/hero** (`bg-brand`):
   - Nav: logo "Barber Time" à esquerda, link "Entrar" → `/login` à direita.
   - Grid duas colunas (empilha no mobile): título + texto + botão "Ver como funciona" (`href="#como-funciona"`) de um lado; mockup estático de agendamento (cartão com nome da barbearia, grade de horários com um slot marcado como ocupado/riscado e outro como selecionado, e uma barra "Pagar com Pix") do outro — tudo recriado com `<div>`s e classes Tailwind, sem necessidade de estado/JS.
2. **Seção "Como funciona"** (`id="como-funciona"`): título + subtítulo + grid de 3 passos numerados (cliente escolhe / cliente paga / você acompanha).
3. **Seção "Features"**: título + subtítulo + grid de 6 itens (site próprio, agendamento online, pagamento por Pix, painel de administração, várias barbearias, funciona no celular).
4. **Seção CTA final** (`id="contato"`, fundo `bg-brand`): título + texto + botão "Acessar o Barber Time" → `/login`.
5. **Footer**: nome da marca.

Conteúdo textual (títulos, parágrafos, labels) copiado da referência, sem alteração de texto — inclusive os trechos sobre Pix e múltiplas barbearias, tratados como marketing aspiracional conforme já decidido na spec.

## O que muda em relação à referência

- Nenhum `<style>` próprio — tudo em classes Tailwind.
- Sem `prefetch`/JS de tema (`data-theme`) — o dark mode já é resolvido pelo mecanismo global do app.
- Link de entrar/acessar aponta para `/login` em vez da URL do Vercel hardcoded.
- Ícone/favicon e metadata (`<title>`, etc.) continuam vindo do `app/layout.tsx` atual — não duplicados aqui.

## Testes

Sem lógica nova (sem estado, sem fetch, sem permissão) — não há o que testar em unit test além de garantir que a página renderiza. Se o projeto já teve o padrão de testar page.tsx simples antes, segue o mesmo padrão; caso contrário, não cria teste novo só pra conteúdo estático.

## Validação (Etapa 5)

- `tsc --noEmit`, `eslint`, `next build` (confirma que a rota `/` continua gerando como página estática/pública).
- Teste manual visual (claro e escuro) via `npm run dev`.
