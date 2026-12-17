# Plano Técnico — Sistema compartilhado de Modal e Input

Data: 2026-12-16

## Arquivos novos

- `web/app/components/Modal.tsx` — Modal (casca + 4 áreas + 3 variantes), tudo no mesmo arquivo.
- `web/app/components/modalSomenteLeituraContext.ts` — contexto neutro + hook `useSomenteLeitura()`, importado tanto por `Modal.tsx` (quem provê o valor) quanto por `Input.tsx` (quem só consome). Existe como arquivo separado justamente para que `Input.tsx` nunca precise importar nada de `Modal.tsx` — ele depende só desse contexto mínimo, nunca da variante/enum do Modal.
- `web/app/components/Input.tsx` — as 8 variantes de campo, todas no mesmo arquivo.
- `web/app/lib/formatadores/numero.ts` — funções puras de formatação numérica (CPF, telefone, moeda, número), reaproveitadas tanto para a máscara em modo edição quanto para a exibição em modo leitura.
- `web/app/lib/formatadores/texto.ts` — reservado para formatação de texto; nenhuma das 8 variantes de Input precisa disso nesta demanda, mas a pasta já nasce com a separação por tipo (número vs texto).

Nenhum arquivo existente é alterado (migração de telas fica para depois, conforme já combinado no spec).

## `modalSomenteLeituraContext.ts`

```ts
const SomenteLeituraContext = createContext(false); // default: editável
export function useSomenteLeitura(): boolean {
  return useContext(SomenteLeituraContext);
}
export { SomenteLeituraContext }; // só Modal.tsx usa o Provider diretamente
```

## `Modal.tsx`

- Context interno (não exportado) guardando `{ variante, onClose }` — usado só pelo `Modal.Cabecalho`, que vive no mesmo arquivo e por isso pode ler a variante crua sem violar a regra de que só o Input não deve conhecê-la.
- `Modal` (raiz): props `{ variante: "criacao" | "edicao" | "visualizacao"; onClose: () => void; children }`. Renderiza overlay (clique fecha, `stopPropagation` no cartão — mesmo padrão já usado em `DetailModal`/`ConfirmModal`) e o cartão. Dentro, provê os dois contexts: o interno (`{ variante, onClose }`) e o `SomenteLeituraContext` com valor `variante === "visualizacao"`.
- `Modal.Cabecalho`: props `{ titulo: string }`. Lê `{ variante, onClose }` do context interno. Ícone fixo por variante: `criacao` → `Plus`, `edicao` → `Pencil`, `visualizacao` → nenhum ícone. Renderiza título + ícone à esquerda, botão de fechar (`X`) à direita — mesmo visual de `DetailModal`/`ConfirmModal` hoje.
- `Modal.Corpo`: wrapper simples (`flex flex-col gap-4`), sem lógica própria — só padroniza o espaçamento interno do conteúdo.
- `Modal.Rodape`: wrapper simples (`mt-4 flex justify-end gap-2 border-t border-border-subtle pt-4`) — mesmo visual da área `acoes` do `DetailModal` atual.
- `Modal.Avisos`: props `{ tipo: "erro" | "info"; children }`. `erro` → fundo `bg-red-500/15`, texto `text-red-500`, ícone `AlertCircle`. `info` → fundo `bg-amber-500/15`, texto `text-amber-600` (ou equivalente), ícone `Info`. Só a caixa do aviso recebe o fundo esmaecido, não o modal inteiro — a tela só renderiza esse subcomponente quando houver algo a avisar (ex.: `{erro && <Modal.Avisos tipo="erro">{erro}</Modal.Avisos>}`).

## `Input.tsx`

Uma base interna (não exportada) resolve o que é comum às 8 variantes: label, leitura do `useSomenteLeitura()`, e a renderização em modo leitura (texto estático: label em `text-xs font-medium text-muted-foreground`, valor em `text-sm text-foreground` — mesmo estilo já usado nos `campos` do `DetailModal`).

Todas as variantes compartilham o mesmo contrato de props (`label`, `value: string`, `onChange: (valor: string) => void`, `required?`, `placeholder?`), para manter consistência entre elas; `InputSelect` recebe adicionalmente `opcoes: { value: string; label: string }[]`.

Variantes exportadas: `InputTexto`, `InputEmail`, `InputSenha`, `InputSelect`, `InputTelefone`, `InputNumero`, `InputMoeda`, `InputCpf`. As 4 primeiras (texto/email/senha/select) só diferem no `type`/elemento HTML e na formatação de leitura; as 4 últimas (telefone/número/moeda/CPF) aplicam, via `formatadores/numero.ts`, a mesma função de formatação tanto ao digitar (mascarando o valor exibido, mas propagando ao `onChange` um valor normalizado — ex.: CPF só com dígitos) quanto ao exibir em modo leitura.

`InputSenha` inclui alternância de mostrar/ocultar senha (estado interno `mostrar`, ícone `Eye`/`EyeOff` clicável dentro do campo), mesmo comportamento já usado em `login/page.tsx` — pensando em futuramente migrar essa tela para o Input compartilhado. Em modo leitura, a senha nunca é exibida (nem mascarada nem em texto puro) — não faz sentido mostrar senha num modal de visualização.

`InputCpf` só formata visualmente (`000.000.000-00`); não valida o dígito verificador do CPF nesta demanda (ficaria para uma demanda futura, se necessário).

## `formatadores/numero.ts`

Funções puras, sem dependência externa:
- `formatarCpf(digitos: string): string` → `000.000.000-00`.
- `formatarTelefone(digitos: string): string` → `(00) 00000-0000` ou `(00) 0000-0000` conforme a quantidade de dígitos.
- `formatarMoeda(valor: number): string` → via `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })`, nativo do JS.
- `formatarNumero(digitos: string): string` → filtra para manter só dígitos (campo de número inteiro simples; sem casas decimais nesta primeira versão).

## Testes

- `formatadores/numero.test.ts`: casos de formatação para cada função.
- `Modal.test.tsx`: ícone correto por variante no Cabeçalho; `Avisos` com cor/ícone certos por `tipo`; clique no overlay fecha; clique no cartão não fecha (propagação).
- `Input.test.tsx`: cada variante renderiza editável quando fora de um Modal ou dentro de um Modal não-visualização; renderiza como texto estático quando dentro de um Modal em modo visualização; as variantes com máscara formatam corretamente tanto editando quanto em leitura; `InputSenha` alterna entre `type="password"`/`type="text"` ao clicar no ícone, e nunca renderiza a senha em modo leitura.

## Fora de escopo (reafirmando o spec)

- Nenhuma tela existente é migrada para os novos componentes.
- `ConfirmModal` não é alterado.
- Nenhuma dependência nova é adicionada (`package.json` inalterado).
