# Plano: Overflow no menu de navegação flutuante (mobile)

## Arquivo afetado

- `web/app/(shell)/ShellChrome.tsx` (único arquivo alterado)
- `web/app/(shell)/ShellChrome.test.tsx` (novo — não existe teste hoje para
  este componente)

## Abordagem técnica

Sem media query em JS (decisão: contagem fixa, sem `ResizeObserver`). A
separação mobile/desktop continua sendo feita só por classes Tailwind
responsivas (`sm:`), como já é hoje — sem novo estado de "é mobile".

1. Dividir a lista filtrada de tabs em dois grupos:
   ```tsx
   const tabsVisiveis = TABS.filter(...).filter((_, i) => i < 4);
   // 4 é a contagem fixa confirmada no spec.md
   const tabsOverflow = TABS.filter(...).filter((_, i) => i >= 4);
   ```
   (a função de filtro por permissão já existente é extraída para uma
   variável `tabsPermitidos` antes de fatiar, para não repetir o `.filter`
   de permissão duas vezes.)

2. Novo estado `maisAberto` (padrão `useState(false)`) e um novo `useRef`
   (`maisRef`), reaproveitando exatamente o mesmo hook de "clique fora"
   (`handleClickFora`) já usado pelo menu de conta — generalizado para
   fechar ambos os menus (conta e "mais") quando o clique for fora de
   qualquer um dos dois, não só o de conta. Hoje o efeito já fecha só
   `menuAberto`; passa a fechar os dois, cada um checando seu próprio ref.

3. Renderização do container de navegação (substitui o bloco atual de
   `TABS.filter(...).map(...)`):
   ```tsx
   <div className="fixed inset-x-0 bottom-6 z-50 flex justify-center gap-3 sm:left-6 sm:top-24 sm:inset-x-auto sm:bottom-auto sm:flex-col">
     {tabsVisiveis.map((tab) => <NavButton key={tab.href} tab={tab} active={...} />)}

     {tabsOverflow.length > 0 && (
       <div ref={maisRef} className="relative sm:hidden">
         <button
           onClick={() => setMaisAberto((v) => !v)}
           aria-label="Mais opções"
           className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-background text-muted-foreground shadow-xl ring-1 ring-border-subtle hover:bg-brand hover:text-surface hover:ring-brand"
         >
           <MoreHorizontal size={20} />
         </button>

         {maisAberto && (
           <div className="absolute bottom-14 left-1/2 w-56 -translate-x-1/2 rounded-md border border-border-subtle bg-background p-1 shadow-xl">
             {tabsOverflow.map((tab) => (
               <Link
                 key={tab.href}
                 href={tab.href}
                 onClick={() => setMaisAberto(false)}
                 className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
                   pathname === tab.href
                     ? "bg-brand text-surface"
                     : "text-muted-foreground hover:bg-muted-bg hover:text-foreground"
                 }`}
               >
                 <tab.icon size={16} />
                 {tab.label}
               </Link>
             ))}
           </div>
         )}
       </div>
     )}

     {tabsOverflow.map((tab) => (
       <NavButton key={tab.href} tab={tab} active={...} className="hidden sm:flex" />
     ))}
   </div>
   ```
   - `tabsVisiveis` sempre aparece, mobile e desktop, igual hoje.
   - O botão "Mais" + dropdown só existe/aparece no mobile (`sm:hidden`
     no wrapper do botão) — no desktop ele desaparece completamente.
   - `tabsOverflow` renderizado como círculos normais (mesmo componente dos
     visíveis) fica oculto no mobile (`hidden`) e visível no desktop
     (`sm:flex`) — reproduzindo exatamente o layout vertical completo que já
     existe hoje no desktop, sem limite.
   - Extraio o JSX do botão circular individual (hoje inline dentro do
     `.map`) para um pequeno componente interno `NavButton` só para não
     duplicar o JSX entre `tabsVisiveis` e `tabsOverflow`.

4. Fechar o dropdown "Mais" automaticamente ao navegar: cada `Link` dentro
   dele já chama `setMaisAberto(false)` no `onClick` (ver acima) — evita que
   o menu fique aberto por cima da próxima tela.

## Diferença de comportamento vs. hoje

- Mobile, com 5+ itens permitidos: antes, os itens saiam/sobrepunham a
  tela; depois, só os 4 primeiros aparecem como círculos, e o restante fica
  atrás do botão "Mais".
- Mobile, com 4 ou menos itens: nenhuma mudança visível (o botão "Mais" não
  é renderizado, `tabsOverflow.length === 0`).
- Desktop: nenhuma mudança — todos os itens continuam aparecendo na coluna
  vertical, botão "Mais" nunca aparece (`sm:hidden`).

## Testes (`ShellChrome.test.tsx`)

Seguindo os mocks já usados em testes de componentes do shell (`useMe`,
`next/navigation`), e mockando `NAV_ITEMS` via `vi.mock("@/app/navItems", ...)`
com uma lista controlada:

- Com 4 itens permitidos: todos aparecem como links, botão "Mais" não é
  renderizado.
- Com 5 itens permitidos: os 4 primeiros aparecem direto; botão "Mais"
  aparece; ao clicar, o dropdown mostra o 1 item restante, cada um como
  link para seu `href`.
- Clicar em um item dentro do dropdown "Mais" fecha o dropdown (verifica
  que o menu não fica mais na tela após o clique).
- Clique fora do dropdown "Mais" (e fora do menu de conta) fecha ambos —
  reaproveita o teste já implícito no comportamento de `handleClickFora`.
- Item ativo (`pathname === tab.href`) recebe a classe/estado visual de
  ativo tanto na fileira quanto dentro do dropdown "Mais".

## Validação (Etapa 5)

- `npx tsc --noEmit`, `npm run lint`, `npx vitest run --pool=forks`,
  `npm run build` em `web/`.
- Checagem manual: abrir `/admin` (usuário com acesso a todos os 9 itens —
  4 fixos + 5 no overflow) numa viewport estreita (DevTools, ex. 375px) e
  confirmar que só 4 ícones +
  "Mais" aparecem, sem overflow horizontal da tela; confirmar que o dropdown
  abre, lista os demais itens, navega corretamente e fecha ao navegar ou
  clicar fora. Repetir em viewport desktop e confirmar que nada mudou
  visualmente em relação ao estado atual.
