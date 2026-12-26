# Plano técnico: Modal de detalhe componentizado

## Decisão de abordagem

Reaproveitar o compound component `Modal.tsx` já existente
(`Modal.Cabecalho`/`Modal.Corpo`/`Modal.Rodape`/`Modal.Avisos`, hoje usado
em `ScheduleView.tsx` e no padrão dos modais de criação) como base dos
novos primitivos, em vez de criar um componente de detalhe totalmente à
parte. Isso evita duplicar o shell visual (overlay, container, blur) que
já existe e mantém um único lugar de verdade para o "corpo" do modal em
todo o projeto.

## 1. Extensão de `web/app/components/Modal.tsx`

- **Novo variante `"detalhe"`** em `ModalVariante`, mapeado para `icon:
  undefined` em `ICONE_POR_VARIANTE` (sem ícone automático de ação, já que
  é modo de visualização, não criação/edição).
- **`Modal.Cabecalho` ganha prop opcional `icon?: LucideIcon`** — quando
  informado, sobrepõe o ícone derivado da variante. É o que permite cada
  tela usar seu próprio ícone de título (`UserIcon`, `Shield`, `Scissors`,
  `Store`, `KeyRound`, `History`), hoje passado via `titleIcon` no
  `DetailModal` genérico.
- **Novo `Modal.Secao`** — componente a ser usado dentro de `Modal.Corpo`:
  ```tsx
  function Secao({
    label,
    icon: Icon,
    children,
  }: {
    label: string;
    icon?: LucideIcon;
    children: React.ReactNode;
  }) {
    return (
      <div className="flex flex-col gap-0.5">
        <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
          {Icon && <Icon size={12} />}
          {label}
        </span>
        <div className="text-sm text-foreground">{children}</div>
      </div>
    );
  }
  ```
  Reaproduz exatamente o visual do `Field` atual do `DetailModal`, só que
  como `children` em vez de uma prop `value`, e explicitamente dentro do
  Body (`Modal.Corpo`), nunca solto.
- `Modal.Corpo` e `Modal.Rodape` continuam como estão (nenhuma mudança
  necessária neles — já servem como Body/Footer genéricos).

## 2. Remoção do `DetailModal` genérico

`web/app/components/DetailModal.tsx` é apagado ao final da migração, já
que nenhuma tela mais o usará (confirmado: só as 6 tabelas abaixo o
importam hoje, nenhum teste dedicado existe para ele).

## 3. Um arquivo de modal de detalhe por tela

Cada tabela ganha um arquivo de modal próprio, ao lado dela (mesma
pasta), em vez de configurar o genérico via prop `fields`:

| Tabela | Novo arquivo |
|---|---|
| `UsersTable.tsx` | `UserDetailModal.tsx` |
| `ProfilesTable.tsx` | `ProfileDetailModal.tsx` |
| `ServicesTable.tsx` | `ServiceDetailModal.tsx` |
| `BarbershopsTable.tsx` | `BarbershopDetailModal.tsx` |
| `PermissionsTable.tsx` | `PermissionDetailModal.tsx` |
| `AuditTable.tsx` | `AuditDetailModal.tsx` |

### Padrão para telas com ações/edição (Usuário, Perfil, Serviço, Barbearia)

Cada uma dessas 4 recebe o registro selecionado (+ listas auxiliares,
como `barbershops`/`profiles` quando aplicável) e `onClose`, controla seu
próprio estado local `editing`, e renderiza:

```tsx
<Modal variante={editing ? "editContent" : "detalhe"} onClose={onClose}>
  <Modal.Cabecalho title="Usuário" icon={UserIcon} />
  {editing ? (
    <Modal.Corpo>
      <UserEditForm
        user={user}
        barbershops={barbershops}
        profiles={profiles}
        onSaved={() => setEditing(false)}
        onCancel={() => setEditing(false)}
      />
    </Modal.Corpo>
  ) : (
    <>
      <Modal.Corpo>
        <Modal.Secao label="Nome" icon={UserIcon}>{user.name}</Modal.Secao>
        {/* ...demais Secoes, mesmos campos/badges de hoje... */}
      </Modal.Corpo>
      <Modal.Rodape>
        <UserActionButtons user={user} onEdit={() => setEditing(true)} onClose={onClose} />
      </Modal.Rodape>
    </>
  )}
</Modal>
```

Os componentes `*ActionButtons`/`*EditForm` já existentes em
`UserActions.tsx`, `ServiceActions.tsx`, `BarbershopActions.tsx` **não são
alterados** — continuam exatamente como estão (incluindo o próprio
botão Cancelar/Salvar interno ao formulário de edição, que já funciona e
está fora do escopo desta spec). Só passam a ser compostos dentro dos
novos primitivos em vez de dentro do `DetailModal` genérico.

`EditPermissionsFields.tsx` (usado por `ProfileDetailModal.tsx`) segue o
mesmo padrão: inalterado, só reposicionado dentro de `Modal.Corpo`.

### Padrão para telas só de visualização (Permissão, Auditoria)

Sem estado de edição, sem `Modal.Rodape`:

```tsx
<Modal variante="detalhe" onClose={onClose}>
  <Modal.Cabecalho title="Permissão" icon={KeyRound} />
  <Modal.Corpo>
    <Modal.Secao label="Chave" icon={KeyRound}>{permission.key}</Modal.Secao>
    <Modal.Secao label="Descrição" icon={FileText}>
      {labelPermissao(permission.key, permission.description)}
    </Modal.Secao>
  </Modal.Corpo>
</Modal>
```

### Conteúdo de cada Secao

Mantido 1:1 com os campos já existentes hoje em cada `DetailModal` atual
(mesmos labels, ícones, badges e lógica condicional — ex.: "Barbearia"
some para `ADMIN` em `UserDetailModal`, lista de badges com scroll em
`ProfileDetailModal`, `pre` com JSON em `AuditDetailModal`). Nenhum
campo é adicionado, removido ou reordenado nesta spec.

## 4. Atualização das 6 tabelas

Cada `*Table.tsx` troca o `import DetailModal from
"@/app/components/DetailModal"` pelo import do novo modal próprio, e a
chamada JSX (hoje `<DetailModal title=... fields=... actions=...
editContent=... />`) passa a ser `<UserDetailModal user={selected}
barbershops={barbershops} profiles={profiles} onClose={() =>
setSelected(null)} />` (parâmetros equivalentes por tela). A lógica de
`useState<T | null>(null)` para `selected` continua na tabela, inalterada.

## 5. Testes

- `ScheduleView.test.tsx` não é afetado (não usa `DetailModal`).
- Nenhum teste dedicado a `DetailModal.tsx` existe hoje — nenhum teste é
  removido ou precisa ser criado para cumprir esta spec; a verificação é
  via `tsc --noEmit` + inspeção visual manual das 6 telas.

## Addendum — unificação de campos via inputs compartilhados

Após a primeira execução (Etapa 4), o dono do projeto pediu um refinamento:
em vez de duas árvores de JSX separadas por campo (uma `Modal.Secao` para
visualização, um `*EditForm` à parte para edição), os campos que já têm
um componente de input compartilhado equivalente (`InputTexto`,
`InputEmail`, `InputSelect`, `InputNumero`, `InputMoeda`) passam a ser
declarados **uma única vez**, usando esse componente compartilhado, que já
intercala sozinho entre modo edição e modo exibição (`useSomenteLeitura()`
+ `ValorEstatico`, mecanismo já existente em `Input.tsx`) conforme o
`variante` do `Modal` ("detalhe" vs "editContent").

**Decisão confirmada pelo dono do projeto**: campos que hoje são exibidos
como `Badge` na visualização (Cargo, Status, Duração, Ação) **não entram**
nessa unificação — continuam como `Modal.Secao` com `Badge`, visíveis só
no modo visualização (como já é hoje), fora do mecanismo de
`useSomenteLeitura()`. Só os campos de texto puro entram na unificação:

- **Usuário**: Nome (`InputTexto`), E-mail (`InputEmail`), Barbearia
  (`InputSelect`, só quando `role === "BARBER"`). Cargo continua
  carve-out (Badge na visualização, `InputSelect` próprio só durante
  edição, com seu próprio estado `role`).
- **Serviço**: Nome (`InputTexto`), Preço (`InputMoeda`). Barbeiro não é
  editável hoje (sem campo de troca de barbeiro no `ServiceEditForm`
  atual) — mantido assim. Duração continua carve-out (vira `Badge` na
  visualização).
- **Barbearia**: Nome (`InputTexto`).
- **Perfil**: sem mudança — não tem campos de texto editáveis hoje (só
  edição de permissões via `EditPermissionsFields`, que é lista de
  checkboxes, não inputs de texto/select unificáveis).

### Consequência de implementação

O estado dos campos unificados (`name`, `email`, `barbershopId`, `price`,
etc.) passa a viver diretamente no componente `*DetailModal.tsx` de cada
tela (inicializado via `useState(entidade.campo)`), em vez de dentro de
um `*EditForm` filho separado. O botão Cancelar da edição precisa
resetar esse estado de volta ao valor original da entidade (já que o
campo permanece montado nos dois modos, não há mais remount que resete
sozinho). A lógica de submit (`apiFetch` PATCH + toast +
`router.refresh()`) move junto para dentro do `*DetailModal.tsx`.

As funções `UserEditForm`, `ServiceEditForm` e `BarbershopEditForm` em
`UserActions.tsx`/`ServiceActions.tsx`/`BarbershopActions.tsx` são
removidas (substituídas pelo que passa a viver no `*DetailModal.tsx`);
`*ActionButtons` (usado só no modo visualização) continua como está.

## Ordem de execução sugerida

1. Estender `Modal.tsx` (variante `"detalhe"`, `Cabecalho` com `icon`,
   `Modal.Secao`).
2. Criar os 6 arquivos de modal de detalhe, um de cada vez, cada um
   seguido da atualização da tabela correspondente e de `tsc --noEmit`.
3. Apagar `DetailModal.tsx` só depois que as 6 tabelas estiverem
   migradas e `tsc --noEmit` confirmar que nada mais o importa.
