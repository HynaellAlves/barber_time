# Spec — `Table`/`TableRow`: variante "lista" compartilhada

## Objetivo

Unificar as listagens em card (horário de trabalho, visão "Tabela" de agendamentos) no componente compartilhado `Table`/`TableRow`, como uma variante, em vez de cada tela reimplementar seu próprio card com `<div>`s soltos.

## Necessidade

`Table`/`TableRow` (`web/app/components/`) hoje só renderizam `<table>`/`<tr>`/`<td>`, usados por serviços, usuários, barbearias, perfis, permissões e auditoria. `WorkScheduleView.tsx` e `ScheduleView.tsx` (visão "Tabela" de agendamentos) têm suas próprias listas de card em `<div>`, visualmente parecidas mas duplicadas, fora do componente compartilhado.

## Método

Confirmado com o dono do projeto: adicionar uma prop de variante (`variante="tabela" | "lista"`) ao mesmo componente `Table`/`TableRow`, em vez de criar um componente irmão dedicado. Quando `variante="lista"`, `Table` renderiza um `<div>` em vez de `<table>` (sem necessidade de `headers`), e `TableRow` renderiza um card em `<div>`/`<button>` (dependendo de ter `onClick` ou não) em vez de `<tr>`/`<td>`.

## Pontos afetados

- `web/app/components/Table.tsx` e `web/app/components/TableRow.tsx`: ganham a variante.
- `web/app/(shell)/work-schedule/WorkScheduleView.tsx`: linha de cada dia passa a usar `Table`/`TableRow` (variante lista) em vez do card manual.
- `web/app/(shell)/barber/ScheduleView.tsx`: cards da visão "Tabela" (lista principal e lista do modal de um dia selecionado) passam a usar `Table`/`TableRow` (variante lista).

## Fora de escopo

- Sem mudança visual perceptível além da unificação de componente — mesmo estilo (`rounded-xl border border-border-subtle bg-muted-bg p-3`) hoje duplicado nos três lugares.
- Sem mudança na visão "Calendário" de agendamentos nem no modo `<table>` padrão das demais listagens.
