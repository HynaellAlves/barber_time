# Spec — Ações nos modais de detalhe e botão compartilhado

Data: 2026-12-13

## Ideia central

Mover os botões de ação (editar, desativar, editar permissões) de dentro das linhas das tabelas para dentro do modal de detalhes que já abre ao clicar no item, e padronizar o estado de carregamento de todos os botões de ação através de um componente de botão compartilhado, seguindo o mesmo padrão visual já usado no botão de login (ícone `Loader2` girando no lugar do texto, `disabled` + opacidade reduzida).

## Objetivo

- As linhas das tabelas (`UsuariosTabela`, `PerfisTabela`) deixam de ter uma coluna de ação com botões; essas ações passam a viver dentro do `DetailModal` que já abre ao clicar na linha.
- Criar um componente `Button` compartilhado em `web/app/components/`, com uma prop de carregamento que troca o conteúdo do botão pelo ícone `Loader2` girando e desabilita o clique — mesmo comportamento hoje implementado manualmente só no botão de login.
- Todos os botões de ação que hoje disparam uma chamada à API (criar/editar/desativar usuário, criar/editar barbearia, salvar permissões do perfil, login) passam a usar esse componente.

## Necessidade

- Hoje os botões de ação ficam na própria linha da tabela, misturados com a navegação de clique-para-detalhe (precisando de `stopPropagation`). Mover para dentro do modal de detalhe deixa a linha só para visualização e concentra as ações no mesmo lugar que já mostra os dados do item.
- O feedback de carregamento existe hoje só no botão de login, implementado manualmente; os demais botões de ação (salvar edição, desativar, criar) não dão nenhum feedback visual enquanto aguardam a resposta da API, o que pode levar a cliques duplicados.

## Escopo confirmado

- `UsuariosTabela.tsx`: remove a coluna de ação da linha; as ações de editar/desativar passam a aparecer dentro do `DetailModal` do usuário selecionado.
- `PerfisTabela.tsx`: remove o botão de ação da linha; o botão de editar permissões passa a aparecer dentro do `DetailModal` do perfil selecionado.
- `PermissoesTabela.tsx`: sem alteração (não tem ação).
- Barbearias: **fora do escopo** — a lista de barbearias ainda não segue o padrão de tabela/linha-clicável/modal (é uma lista de cards com `BarbeariaAcoes` inline), então não é alterada nesta demanda.
- Novo componente `Button` compartilhado, com suporte a estado de carregamento, usado em todos os botões de ação do sistema (incluindo o botão de login, substituindo a implementação manual atual).

## Pontos afetados

- `web/app/components/Button.tsx` (novo).
- `web/app/components/DetailModal.tsx` (passa a aceitar uma área de ações opcional).
- `web/app/(shell)/admin/usuarios/UsuariosTabela.tsx`, `UsuarioAcoes.tsx`.
- `web/app/(shell)/admin/perfis/PerfisTabela.tsx`, `EditarPermissoesModal.tsx`.
- `web/app/(shell)/admin/usuarios/NovoUsuarioModal.tsx`.
- `web/app/login/page.tsx`.

## Fora do escopo

- Barbearias (lista de cards, sem padrão de tabela/modal ainda).
- Qualquer alteração de comportamento das chamadas à API — só o componente visual e onde os botões vivem.
