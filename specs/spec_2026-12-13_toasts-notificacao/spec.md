# Spec — Toasts de notificação de ações do sistema

Data: 2026-12-13

## Ideia central

Criar um sistema de toasts (notificações temporárias) compartilhado, usado para dar feedback visual de ações realizadas no sistema (ex.: "Barbearia salva com sucesso", "Usuário desativado", erros de requisição), exibido no canto da tela e descartável automaticamente ou manualmente.

## Objetivo

Padronizar o feedback de ações do usuário em todo o sistema através de um componente de toast único e reutilizável, inspirado visualmente na referência enviada pelo dono do projeto (cartão escuro, ícone circular de status, texto, botão de fechar), mas usando exclusivamente os tokens de cor já definidos no projeto (`surface`, `surface-raised`, `surface-border`, `brand` e variações, `background`/`foreground`), sem introduzir paleta nova.

## Necessidade

Atualmente não existe nenhum mecanismo de feedback de ação (toast/snackbar) no sistema. Ações como salvar, editar ou desativar um registro não têm nenhuma confirmação visual além do recarregamento da tela, o que dificulta a percepção de que a ação foi concluída (ou falhou).

## Métodos levantados

- Construir um componente próprio (`ToastProvider` + hook `useToast`), em vez de usar uma biblioteca externa (ex. `sonner`), mantendo consistência com os demais componentes compartilhados já criados no projeto (`Table`, `TableRow`, `DetailModal`), que também foram construídos do zero com os tokens de cor do projeto.
- O provider ficaria na raiz do app (`web/app/layout.tsx`), disponibilizando o hook `useToast` para qualquer tela/componente cliente do sistema.
- Suporte a pelo menos as variantes de sucesso, erro e informação, cada uma com uma cor de ícone distinta dentro da paleta já existente.

## Pontos afetados

- Novo componente compartilhado de toast (local a definir no detalhamento técnico) em `web/app/components/`.
- `web/app/layout.tsx` (ou equivalente), para registrar o provider na raiz da aplicação.
- Nenhuma tela existente é alterada nesta demanda além da infraestrutura do toast em si — a integração do toast em ações específicas (salvar barbearia, editar usuário etc.) fica fora do escopo desta spec, a não ser que o dono do projeto peça explicitamente.

## Ampliação de escopo (pós Etapa 5 da infraestrutura)

Com o `ToastProvider`/`useToast` já implementado e validado, o dono do projeto pediu a integração em telas específicas, mais a criação de uma tela/modal de edição de permissões de perfil (mecânica deixada em aberto em demanda anterior).

### Objetivo da ampliação

Integrar `useToast()` nas ações de escrita já existentes no sistema, dando feedback de sucesso/erro ao usuário, e criar o modal de edição de permissões por perfil com uma única chamada de salvamento (em vez de uma chamada por checkbox alterado).

### Necessidade

- Ações de criar/editar/desativar usuários e barbearias hoje não têm nenhuma confirmação visual.
- A atribuição/revogação de permissão por perfil não tem nenhuma UI (os endpoints existem desde a demanda de perfis/permissões, mas não são chamados por nenhuma tela).

### Pontos afetados — integração de toast

- `web/app/(shell)/admin/usuarios/NovoUsuarioModal.tsx` — criar usuário.
- `web/app/(shell)/admin/usuarios/UsuarioAcoes.tsx` — editar e desativar usuário.
- `web/app/(shell)/admin/barbearias/CriarBarbeariaForm.tsx` — criar barbearia.
- `web/app/(shell)/admin/barbearias/BarbeariaAcoes.tsx` — editar barbearia.

Fora do escopo: login e logout (não recebem toast, conforme já alinhado).

### Pontos afetados — modal de permissões por perfil

- Nova ação na tela `web/app/(shell)/admin/perfis/PerfisTabela.tsx` (ícone, visível apenas com permissão `perfis.editar`) que abre um modal novo listando o catálogo completo de permissões, com checkbox marcado conforme o que o perfil já possui.
- O modal mantém o estado das marcações localmente, sem nenhuma chamada à API durante a interação.
- Um único clique em "Salvar" calcula a diferença entre o estado original e o atual, e dispara as chamadas necessárias aos endpoints já existentes (`POST /perfis/:id/permissoes` para conceder, `DELETE /perfis/:id/permissoes/:permissaoId` para revogar) — sem criar endpoint novo de lote no backend.
- Toast de sucesso ou erro ao final da operação.

## Fora do escopo

- Integração do toast em fluxos de ação já existentes (isso pode ser pedido como demanda separada). *(superado pela ampliação de escopo acima)*
- Uso de biblioteca externa de notificações.
- Criação de endpoint de lote (batch) no backend para atribuição de permissões — a simplificação é apenas na experiência do usuário (uma ação de salvar), não na quantidade de requisições HTTP.
