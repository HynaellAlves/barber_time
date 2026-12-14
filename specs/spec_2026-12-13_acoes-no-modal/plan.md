# Plan — Ações nos modais de detalhe e botão compartilhado

Data: 2026-12-13

## `web/app/components/Button.tsx` (novo, `"use client"`)

Componente de botão genérico, substituindo os `<button>` manuais usados para ações que chamam a API.

```tsx
type ButtonProps = {
  carregando?: boolean;
  variant?: "primary" | "ghost" | "danger";
} & React.ButtonHTMLAttributes<HTMLButtonElement>;
```

- `variant="primary"`: estilo atual do botão de login/salvar (`bg-brand`/`bg-brand-strong`, texto claro) — usado em "Salvar", "Criar", "Entrar".
- `variant="ghost"`: estilo atual dos ícones de ação (`text-muted-foreground`, `hover:bg-muted-bg`) — usado para "Editar", "Cancelar".
- `variant="danger"`: estilo atual do botão de desativar (`hover:text-red-500`) — usado para "Desativar".
- Prop `carregando`: quando `true`, o botão fica `disabled`, aplica `opacity-70 cursor-not-allowed` e troca o conteúdo (`children`) por `<Loader2 size={18} className="animate-spin" />` — réplica exata do padrão hoje só no botão de login.
- Demais props HTML (`type`, `onClick`, `disabled`, `aria-label`, `className` extra) repassadas via spread.

## `web/app/components/DetailModal.tsx`

- Nova prop opcional `acoes?: React.ReactNode`.
- Quando presente, renderiza `acoes` num bloco ao final do card, após a lista de `campos`, separado por uma borda superior (`border-t border-border-subtle pt-4 mt-1`) e alinhado à direita (`flex justify-end gap-2`).
- Sem a prop, comportamento idêntico ao atual (usado por `PermissoesTabela`, que não tem ações).

## `web/app/(shell)/admin/usuarios/UsuarioAcoes.tsx`

- Deixa de renderizar o botão `Pencil`/`Ban` "soltos"; passa a expor só o conteúdo de ação (botões via `Button`) e o formulário de edição (modal próprio, inalterado em estrutura, mas usando `Button` com `carregando` no submit).
- Adiciona estado `carregando` (editar e desativar), usado nos `Button` correspondentes.
- Os botões "Editar" e "Desativar" deixam de ficar escondidos atrás de `podeEditar`/`podeDesativar` na linha da tabela; continuam com a mesma checagem de permissão, só que agora renderizados onde o componente for colocado (dentro do `DetailModal`, via prop `acoes`).

## `web/app/(shell)/admin/usuarios/UsuariosTabela.tsx`

- Remove a 5ª coluna (`""`) e o `<td>` de ações da linha, junto com o `stopPropagation` que só existia por causa dela.
- `Table` volta a ter só 4 headers (`["Nome", "E-mail", "Barbearia", "Cargo"]`).
- No `DetailModal` do usuário selecionado, passa `acoes={<UsuarioAcoes user={selecionado} barbearias={barbearias} />}`.

## `web/app/(shell)/admin/perfis/EditarPermissoesModal.tsx`

- Troca o botão de "Salvar" (`salvando ? "Salvando..." : "Salvar"`) pelo componente `Button` com `carregando={salvando}`.
- Botão "Cancelar" também passa a usar `Button` (`variant="ghost"`).

## `web/app/(shell)/admin/perfis/PerfisTabela.tsx`

- Remove a 5ª coluna (`""`) e o `<td>` de ação da linha.
- `Table` volta a ter só 4 headers (`["Perfil", "Descrição", "Permissões", "Status"]`).
- No `DetailModal` do perfil selecionado, passa `acoes={podeEditar && <Button variant="ghost" onClick={() => setEditando(perfil)}><Pencil size={14} /> Editar permissões</Button>}`.

## `web/app/(shell)/admin/usuarios/NovoUsuarioModal.tsx`

- Botão de submit ("Criar usuário") passa a usar `Button` com `carregando` (novo estado) durante a chamada.

## `web/app/(shell)/admin/barbearias/*` e `CriarBarbeariaForm.tsx`/`BarbeariaAcoes.tsx`

- Fora do escopo da movimentação de ações (barbearias não é tabela/modal), mas os botões de submit desses dois arquivos também passam a usar o `Button` compartilhado com `carregando`, já que isso faz parte do objetivo "todos os botões de ação que chamam a API usam o componente".

## `web/app/login/page.tsx`

- Botão "Entrar" passa a usar o `Button` compartilhado (`variant="primary"`, `carregando={carregando}`), removendo a lógica manual de troca de conteúdo — o componente passa a ser a fonte única desse padrão.

## Ampliação — edição dentro do próprio `DetailModal` (estado visualização/edição)

Pedido do dono do projeto antes da Etapa 5: a edição deixa de abrir um modal novo por cima; o `DetailModal` passa a controlar um estado interno de visualização/edição.

### `web/app/components/DetailModal.tsx`

- Adiciona estado interno `const [editando, setEditando] = useState(false)`.
- Prop `acoes` muda de tipo: `acoes?: (entrarEmEdicao: () => void) => React.ReactNode` — chamada só no modo visualização, recebe a função que ativa o modo edição.
- Nova prop `edicao?: (sairDaEdicao: () => void) => React.ReactNode` — chamada só no modo edição, recebe a função que volta ao modo visualização; quando presente e `editando === true`, substitui a lista de `campos` + `acoes` pelo conteúdo retornado.
- Ao fechar o modal (`onClose`), reseta `editando` para `false` (para não reabrir em edição na próxima seleção).

### `web/app/(shell)/admin/usuarios/UsuarioAcoes.tsx`

- Deixa de controlar `mostrarForm` (abrir/fechar modal próprio). Passa a exportar duas funções auxiliares usadas pelo `UsuariosTabela`:
  - `renderAcoes(entrarEmEdicao)`: botões "Editar" (chama `entrarEmEdicao`) e "Desativar" (abre o `ConfirmModal`, que continua como está).
  - `renderEdicao(sairDaEdicao)`: o formulário atual (nome/e-mail/barbearia + botão "Salvar"), chamando `sairDaEdicao()` ao salvar com sucesso, sem overlay/card próprio (o card já é o do `DetailModal`).
- Na prática, vira um componente com duas exportações (ou um único componente que recebe `modo: "acoes" | "edicao"` e as duas funções de transição) — a decisão de como estruturar o arquivo é pontual de implementação.

### `web/app/(shell)/admin/usuarios/UsuariosTabela.tsx`

- `acoes={(entrarEmEdicao) => <UsuarioAcoesBotoes user={selecionado} onEditar={entrarEmEdicao} />}`
- `edicao={(sairDaEdicao) => <UsuarioFormEdicao user={selecionado} barbearias={barbearias} onSalvo={sairDaEdicao} />}`

### `web/app/(shell)/admin/perfis/EditarPermissoesModal.tsx` e `PerfisTabela.tsx`

- O conteúdo hoje em `EditarPermissoesModal` (lista de checkboxes + "Salvar"/"Cancelar") passa a ser usado como o `edicao` do `DetailModal` do perfil, em vez de um modal próprio com seu próprio overlay.
- `acoes={(entrarEmEdicao) => podeEditar && <Button variant="ghost" onClick={entrarEmEdicao}><Pencil size={14}/> Editar permissões</Button>}`
- `edicao={(sairDaEdicao) => <EditarPermissoesCampos perfil={selecionado} catalogo={catalogo} onSalvo={sairDaEdicao} onCancelar={sairDaEdicao} />}` (renomeado de `EditarPermissoesModal`, sem overlay próprio).

## Verificações previstas na Etapa 3/5

- `npm run build` em `web/`.
- `npm audit --omit=dev` em `web/`.
- Conferir visualmente (relato) que o botão de login continua idêntico depois da troca para o componente compartilhado.
