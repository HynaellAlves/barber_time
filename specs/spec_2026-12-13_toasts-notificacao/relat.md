# Relatório — Toasts de notificação de ações do sistema

Data: 2026-12-13

## Parte 1 — Infraestrutura do toast (já validada anteriormente)

`ToastProvider`/`useToast` criado em `web/app/components/ToastProvider.tsx`, integrado em `web/app/layout.tsx`. Build e `npm audit` ok na época.

## Parte 2 — Ampliação: integração nas telas + modal de permissões por perfil

### Execução vs. Plano

Seguiu o `plan.md` sem desvios:

- **Toast nas ações existentes** — `useToast()` chamado em exatamente 4 componentes de ação:
  - `NovoUsuarioModal.tsx` — "Usuário criado com sucesso." / erro inline + toast.
  - `UsuarioAcoes.tsx` — `salvarEdicao`: "Usuário atualizado com sucesso."; `desativar`: passou a checar `res.ok` (antes não checava) e dar toast de sucesso/erro conforme o plano previa.
  - `CriarBarbeariaForm.tsx` — "Barbearia criada com sucesso." / erro inline + toast.
  - `BarbeariaAcoes.tsx` — "Barbearia atualizada com sucesso." / erro inline + toast.
  - Login e logout não receberam toast, conforme alinhado.

- **Modal de permissões por perfil** — `EditarPermissoesModal.tsx` criado:
  - Lista o catálogo completo de permissões com checkbox, estado local (`Set<string>`) sem nenhuma chamada à API durante a interação.
  - Botão "Salvar" calcula diff (`adicionadas`/`removidas`) e dispara `Promise.all` com as chamadas aos endpoints já existentes (`POST`/`DELETE /perfis/:id/permissoes...`) — nenhum endpoint de lote novo criado, conforme decidido.
  - Em sucesso: toast de sucesso, `onSaved()` (→ `router.refresh()`) e fecha o modal. Em falha: toast de erro, modal permanece aberto.
  - `PerfisTabela.tsx` ganhou a 5ª coluna de ação (ícone `Pencil`), visível apenas com `perfis.editar`, com `stopPropagation` para não conflitar com o clique de abrir o `DetailModal` de detalhes — mesmo padrão já usado em `UsuariosTabela.tsx`.
  - `perfis/page.tsx` passou a repassar o `catalogo` (já retornado por `GET /perfis`) para `PerfisTabela`.

### Verificações

- `npm run build` (web): sucesso, todas as rotas geradas normalmente, sem erros de TypeScript.
- `npm audit --omit=dev` (web): 0 vulnerabilidades.
- Busca por `useToast()` no projeto: retorna exatamente os 5 pontos previstos no plano (4 ações existentes + o novo modal), mais o próprio `ToastProvider` — confirma que não houve integração em locais fora do escopo (ex. login/logout permanecem sem toast).
- Nenhuma dependência nova, nenhum endpoint novo no backend.

## Conclusão

Demanda concluída conforme especificado em ambas as etapas (infraestrutura + ampliação). Nenhum ponto de segurança, quebra ou desvio de diretrizes identificado.
