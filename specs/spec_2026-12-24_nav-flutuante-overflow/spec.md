# Spec: Overflow no menu de navegação flutuante (mobile)

## Objetivo

Impedir que o menu de navegação flutuante (`ShellChrome.tsx`) quebre o
layout em telas estreitas (mobile) quando a quantidade de itens visíveis
para o usuário cresce.

## Necessidade

Hoje `ShellChrome.tsx` renderiza um botão circular (48px) por item de
`NAV_ITEMS` (`web/app/navItems.ts`), filtrado pelas permissões do usuário
logado. No mobile, esses botões ficam numa fileira horizontal centralizada
(`flex justify-center gap-3`, fixa no rodapé da tela). Já com 9 itens
cadastrados hoje (o que um ADMIN vê quase todos), a largura necessária
(9 × 48px + 8 gaps × 12px ≈ 528px) ultrapassa a largura de boa parte dos
celulares, fazendo os botões saírem da tela ou se sobrepor. Esse problema
só cresce conforme novos módulos forem adicionados ao sistema.

No desktop (`sm:` e acima), o menu já vira uma coluna vertical fixa
(`sm:flex-col`, lado esquerdo) — o crescimento vertical é bem mais tolerante
e não é o alvo desta spec.

## Decisão de abordagem

Aplicar overflow **apenas no layout mobile** (abaixo do breakpoint `sm:`):
- Definir um número fixo de itens "prioritários" que continuam visíveis
  diretamente na fileira flutuante.
- Os itens restantes (que não couberem) ficam atrás de um botão adicional
  "Mais", com o mesmo estilo circular dos demais, que abre um menu
  (dropdown ancorado acima do botão, mesmo padrão visual já usado no menu
  de conta — `ShellChrome.tsx:86-105` — para manter consistência).
- O layout desktop (`sm:flex-col`) permanece sem alteração: a coluna vertical
  já comporta o crescimento atual sem quebra visual.

## Fora de escopo

- Qualquer mudança na lista de permissões/itens de `NAV_ITEMS` em si.
- Mudança no menu de conta (`User`/logout) ou no botão de tema — ambos já
  funcionam de forma independente do menu de navegação.
- Mudança no comportamento/estilo do menu de navegação no desktop.
- Priorização dinâmica ou configurável pelo usuário (ex.: favoritar itens) —
  a ordem/prioridade fica fixa, definida pela ordem de `NAV_ITEMS`.

## Pontos afetados

- `web/app/(shell)/ShellChrome.tsx` — lógica do menu de navegação flutuante.

## Decisões confirmadas

- Limite fixo de **4 itens** sempre visíveis na fileira mobile; a partir do
  5º item filtrado para o usuário, aparece o botão "Mais" com o restante.
- A contagem é **fixa** (não calculada por largura real/ResizeObserver) —
  simples, previsível, e fácil de testar sem depender de medir layout real
  em jsdom.

## Testes

Cobertura via contagem de itens mockados (ex.: mockar `NAV_ITEMS` com menos
de 5, exatamente 5, e mais de 5 entradas, todas liberadas por permissão) —
não depende de medir layout real.
