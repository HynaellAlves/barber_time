# Spec: Toggle tabela/calendário na agenda do barbeiro

## Contexto

`web/app/(shell)/barber/ScheduleView.tsx` hoje mostra os agendamentos do
barbeiro apenas na view de mês do `react-big-calendar` (grade de dias,
clique abre modal com os agendamentos daquele dia).

## Objetivo

Adicionar um toggle no topo da tela que alterna entre:

- **Calendário**: comportamento atual, sem alterações.
- **Tabela**: listagem simples e cronológica de todos os agendamentos
  carregados (mesmos dados já buscados em `/api/appointments`), sem
  agrupamento por dia, ordenada por data/hora crescente.

## Decisões confirmadas com o dono

- Tela alvo: `ScheduleView` (barbeiro). Nenhuma outra tela é afetada.
- Formato da tabela: lista cronológica plana (não agrupada por dia).
- O toggle não precisa persistir a escolha entre visitas; a tela sempre
  inicia em "Calendário" (comportamento atual preservado por padrão).

## Escopo

- Dois botões (ou segmented control) "Calendário" / "Tabela" acima da
  área de conteúdo.
- Estado local (`useState`) controla qual view é renderizada; não há
  persistência (localStorage, query string, etc.).
- A view de calendário existente não muda.
- A view de tabela é nova: lista simples, uma linha por agendamento,
  mostrando data, horário (início–fim), cliente e telefone — os mesmos
  campos já exibidos no modal do dia hoje.
- Os estados de loading/erro/vazio existentes continuam valendo para
  ambas as views (compartilham o mesmo carregamento de dados).
- Sem paginação: lista todos os agendamentos já carregados pelo
  `/api/appointments` (mesmo comportamento de busca atual, sem mudança
  de escopo temporal).

## Fora de escopo

- Qualquer alteração no backend/endpoint `/api/appointments`.
- Filtros, busca ou ordenação configurável na tabela.
- Persistência da preferência do usuário.
- Mudanças em outras telas.
