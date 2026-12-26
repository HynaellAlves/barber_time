# Spec — Horário de trabalho: visão em lista + modal de edição por dia

## Objetivo

Substituir a listagem atual de `WorkScheduleView.tsx` (cada dia da semana como um bloco expandido com inputs inline) por linhas compactas, no estilo da visão de tabela da tela de agendamentos (`ScheduleView.tsx`, modo "Tabela"): cada dia como uma linha resumida (dia, status aberto/fechado, horário, intervalo), com um botão de editar que abre um modal — no padrão já usado em `ServiceDetailModal`/`AppointmentDetailModal` — para alterar aquele dia específico.

## Necessidade

Reportado pelo usuário: o layout atual (inputs inline por dia, cada um com checkbox + 2 campos de horário + campo numérico) não funciona bem no mobile — mesmo com o ajuste pontual de `flex-wrap` feito nesta sessão, a tela de horário de trabalho continua distante do padrão visual do resto do app (modais de detalhe por entidade, linhas compactas em listagens).

## Métodos

Confirmado com o dono do projeto: cada linha de dia abre um modal de edição que salva **só aquele dia** (PATCH individual, fecha o modal ao salvar), voltando ao padrão de "salvar por item" já usado em todos os outros modais de detalhe do app (Service/User/Barbershop/Profile), em vez do botão único que salva todos os dias de uma vez (implementado na spec anterior, `spec_2026-12-26_horario-trabalho-botao-unico`).

## Pontos afetados

- `web/app/(shell)/work-schedule/WorkScheduleView.tsx` — lista de linhas compactas por dia, sem mais edição inline nem botão único de salvar tudo.
- Novo componente de modal de edição por dia (nome a definir na Etapa 2), seguindo o padrão `Modal`/`Modal.Rodape` dos demais detail modals.
- `web/app/(shell)/work-schedule/WorkScheduleView.test.tsx` — reescrito para o novo fluxo (abrir modal, editar, salvar, fechar).

## Fora de escopo

- Sem mudança no endpoint `PATCH /work-schedules/:userId/:weekday` (já existente, por dia).
- Sem mudança no seletor de barbeiro (admin) nem na lógica de carregamento de `schedules`.
