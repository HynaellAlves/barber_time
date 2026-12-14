# Plan — Toasts de notificação de ações do sistema

Data: 2026-12-13

## Componente `ToastProvider` (já executado)

Ver implementação já concluída em `web/app/components/ToastProvider.tsx` e integração em `web/app/layout.tsx` (Etapa 4/5 anteriores).

## Ampliação — Integração de toast nas ações existentes

Em cada arquivo abaixo, chamar `const { toast } = useToast();` no topo do componente e:
- Em caso de sucesso (`res.ok`): `toast("<mensagem>", "success")`.
- Em caso de erro (`!res.ok`): manter o `setErro(...)` inline já existente **e** chamar `toast(body?.message ?? "<mensagem de erro padrão>", "error")`.

Pontos e mensagens:
- `NovoUsuarioModal.tsx` → sucesso: "Usuário criado com sucesso."
- `UsuarioAcoes.tsx` → `salvarEdicao`: "Usuário atualizado com sucesso."; `desativar`: "Usuário desativado com sucesso." (o `DELETE` atual não trata erro — passa a verificar `res.ok` e disparar toast de erro também, sem alterar o restante do fluxo).
- `CriarBarbeariaForm.tsx` → sucesso: "Barbearia criada com sucesso."
- `BarbeariaAcoes.tsx` → sucesso: "Barbearia atualizada com sucesso."

Nenhuma mudança de layout ou de requisição HTTP além da chamada a `toast(...)`.

## Ampliação — Modal de edição de permissões por perfil

### Backend

Nenhuma alteração — reutiliza os endpoints já existentes `POST /perfis/:id/permissoes` (conceder) e `DELETE /perfis/:id/permissoes/:permissaoId` (revogar), e as proxies já existentes em `web/app/api/perfis/[id]/permissoes/...`.

### `web/app/(shell)/admin/perfis/page.tsx`

- A resposta de `GET /perfis` já retorna `{ perfis, catalogo }` (definido na demanda anterior de perfis/permissões). Passar a desestruturar `catalogo` também e repassar como prop `catalogo` para `PerfisTabela`.

### Novo componente `web/app/(shell)/admin/perfis/EditarPermissoesModal.tsx` (`"use client"`)

- Props: `perfil: Perfil`, `catalogo: { id: string; chave: string; descricao: string }[]`, `onClose: () => void`, `onSaved: () => void`.
- Estado local: `Set<string>` de `permissaoId` marcados, inicializado a partir de `perfil.permissoes.map(p => p.permissao.id)`.
- Lista o catálogo completo com um checkbox por permissão (chave + descrição), alterando apenas o estado local do `Set` ao marcar/desmarcar — nenhuma chamada à API nesse momento.
- Botão "Salvar":
  - Calcula `adicionadas` (no `Set` atual, não no original) e `removidas` (no original, não no `Set` atual).
  - Dispara `Promise.all` com um `POST` por item de `adicionadas` e um `DELETE` por item de `removidas`, usando as proxies já existentes.
  - Em caso de sucesso (todas as chamadas OK): `toast("Permissões do perfil atualizadas com sucesso.", "success")`, chama `onSaved()` (que faz `router.refresh()`) e `onClose()`.
  - Em caso de qualquer falha: `toast("Erro ao atualizar permissões do perfil.", "error")`, mantém o modal aberto para nova tentativa.
- Visual consistente com `DetailModal.tsx` (mesmo overlay com `backdrop-blur-sm`, mesmo card), mas com lista de checkboxes no lugar dos campos de detalhe e um rodapé com botão "Salvar"/"Cancelar".

### `web/app/(shell)/admin/perfis/PerfisTabela.tsx`

- Importa `useMe` (mesmo padrão de `UsuarioAcoes.tsx`) para checar `perfis.editar`.
- Adiciona uma 5ª coluna de ações (cabeçalho vazio, como em `UsuariosTabela`), com um botão (ícone `Pencil`) visível somente se `me?.permissoes.includes("perfis.editar")`.
- O `<td>` da coluna de ações usa `onClick={(e) => e.stopPropagation()}` (mesmo padrão de `UsuariosTabela.tsx`) para não abrir o `DetailModal` de detalhes ao clicar no botão.
- Estado `editando: Perfil | null`; clique no botão abre `EditarPermissoesModal` para aquele perfil; `onSaved` chama `router.refresh()` (precisa de `useRouter`).

## Verificações previstas na Etapa 3/5

- `npm run build` em `web/`.
- `npm audit --omit=dev` em `web/`.
- Teste manual (relato, já que não há suíte de UI automatizada): abrir o modal, marcar/desmarcar e salvar, conferir que só uma ação do usuário dispara as chamadas.
