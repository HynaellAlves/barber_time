# Relatório — Ações nos modais de detalhe e botão compartilhado

Data: 2026-12-13

## Execução vs. Plano

Seguiu o `plan.md` com um ajuste não antecipado:

- Criado `web/app/components/Button.tsx` (variantes `primary`/`ghost`/`danger`, prop `carregando` com `Loader2`).
- `DetailModal.tsx` ganhou prop `acoes` opcional.
- `UsuariosTabela.tsx` e `PerfisTabela.tsx` perderam a coluna/botão de ação na linha; `UsuarioAcoes` e o botão de editar permissões passaram a ser renderizados dentro do `DetailModal` via `acoes`.
- `NovoUsuarioModal`, `CriarBarbeariaForm`, `BarbeariaAcoes`, `EditarPermissoesModal` e o login passaram a usar `Button`.
- **Ajuste pedido depois da execução inicial**: os botões de ação (variantes `ghost`/`danger`) passaram de ícone-circular para ícone+texto, já que agora vivem dentro do modal e não mais numa célula apertada de tabela.
- **Ajuste técnico no login**: precisou de `!bg-brand-strong`/`!text-white`/`hover:!bg-brand-stronger` (important) para a cor customizada do botão de login sobrepor a cor padrão da variante `primary`.

## Ampliação — extinção de alerts nativos

A pedido do dono do projeto, sem spec formal (autorizado explicitamente a pular essa etapa desta vez):

- Criado `web/app/components/ConfirmModal.tsx` (modal de confirmação compartilhado, mesmo padrão visual dos demais modais, botões "Cancelar"/"Confirmar" via `Button`).
- Único uso de `window.confirm` do sistema (`UsuarioAcoes.tsx`, desativar usuário) substituído por esse modal.
- Confirmado via busca (`window.confirm`/`window.alert`) que não resta nenhum alerta nativo no projeto.

## Verificações

- `npm run build` (web): sucesso em todas as execuções.
- `npm audit --omit=dev` (web): 0 vulnerabilidades em todas as execuções.

## Ampliação final — edição no mesmo modal (alternância visualização/edição)

Pedido depois da ampliação de alerts, antes da Etapa 5 ser rodada: a edição deixou de abrir um modal novo por cima do de detalhes.

- `DetailModal.tsx` passou a ter estado interno `editando`; `acoes`/`edicao` viraram funções que recebem o callback de transição (`entrarEmEdicao`/`sairDaEdicao`); o estado reseta ao fechar o modal.
- `UsuarioAcoes.tsx` foi dividido em `UsuarioAcoesBotoes` (visualização, com o `ConfirmModal` de desativar) e `UsuarioFormEdicao` (edição, sem overlay próprio).
- `EditarPermissoesModal.tsx` foi removido e substituído por `EditarPermissoesCampos.tsx`, com o mesmo conteúdo mas sem overlay/cabeçalho próprios (o `DetailModal` já fornece isso).
- `UsuariosTabela.tsx` e `PerfisTabela.tsx` atualizados para fornecer `acoes`/`edicao` ao `DetailModal`.

### Verificações finais (Etapa 5)

- `npm run build` (web): sucesso.
- `npm audit --omit=dev` (web): 0 vulnerabilidades.
- Busca por `window.confirm`/`window.alert`: nenhum resquício.
- Busca por `stopPropagation` em `usuarios`/`perfis`: nenhum resquício (a técnica só existia por causa das antigas colunas de ação nas linhas, que foram removidas).

## Conclusão

Demanda concluída, incluindo a ampliação de extinção de alerts nativos e a alternância visualização/edição dentro do mesmo `DetailModal`. Nenhum ponto de segurança ou quebra identificado.
