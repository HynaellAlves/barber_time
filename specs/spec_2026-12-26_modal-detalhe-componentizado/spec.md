# Spec: Modal de detalhe componentizado (Header/Body/Footer/Section)

## Ideia central

Substituir o `DetailModal` compartilhado atual (um único bloco de markup,
com uma prop `fields` genérica listando label/ícone/valor) por um conjunto
de componentes primitivos reutilizáveis — Header, Body, Footer e Section
(Section vive dentro do Body, agrupando campos relacionados) — e deixar
que cada tela componha seu próprio modal de detalhe a partir desses
primitivos, em arquivo próprio, ao lado do `page.tsx`/tabela daquela tela,
em vez de um componente genérico único usado por todas.

## Objetivo

- Dar ao modal de detalhe uma estrutura real de seções (Header / Body com
  Sections / Footer), em vez de uma lista linear de campos sem agrupamento.
- Permitir que cada tela estilize/organize seu próprio modal de detalhe
  (ordem de seções, agrupamento de campos relacionados, variações
  pontuais) sem depender de um componente genérico engessado.
- Manter consistência visual entre as telas através dos primitivos
  compartilhados (mesmo Header, mesmo Footer, mesmo estilo de Section),
  mesmo que a composição final seja própria de cada tela.

## Necessidade atendida

Item de débito técnico já registrado em `DEBITOS.md`
("Modal (`DetailModal`) pouco estilizado"): o modal de detalhe hoje é um
bloco único sem estrutura de seções, o que dificulta estilização
consistente e organização de campos relacionados (ex.: agrupar "Dados
pessoais" separado de "Permissões" em telas que crescerem nesse sentido).

## Pontos afetados

- `web/app/components/DetailModal.tsx` — componente genérico atual, a ser
  descontinuado/substituído pelos novos primitivos.
- `web/app/components/Modal.tsx` — compound component já existente
  (`Modal.Cabecalho`/`Modal.Corpo`/`Modal.Rodape`/`Modal.Avisos`), usado
  hoje nos modais de criação/edição; ponto de partida natural para os
  novos primitivos de Header/Body/Footer/Section.
- As 6 tabelas que hoje consomem `DetailModal` com a prop `fields`, cada
  uma ganhando seu próprio arquivo de modal de detalhe na mesma pasta:
  - `web/app/(shell)/admin/users/UsersTable.tsx`
  - `web/app/(shell)/admin/profiles/ProfilesTable.tsx`
  - `web/app/(shell)/services/ServicesTable.tsx`
  - `web/app/(shell)/admin/barbershops/BarbershopsTable.tsx`
  - `web/app/(shell)/admin/permissions/PermissionsTable.tsx`
  - `web/app/(shell)/admin/audit/AuditTable.tsx`

## Fora de escopo

- Qualquer mudança de conteúdo/dado exibido nos modais (campos, badges,
  ícones já definidos continuam os mesmos — só a estrutura/composição
  muda).
- O débito "salvar edição num modal não fecha, só volta pra
  visualização" (registrado separadamente em `DEBITOS.md`) não é
  resolvido nesta spec, a não ser que o dono do projeto peça
  explicitamente durante a execução.
