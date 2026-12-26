# Spec — Horário de trabalho com botão único de salvamento

## Objetivo

Substituir os 7 botões de salvar (um por dia da semana) em `WorkScheduleView.tsx` por um único botão que salva todas as alterações pendentes de uma vez.

## Necessidade

`WorkScheduleView.tsx` (`/work-schedule`) exige uma ação de salvar separada para cada um dos 7 dias da semana, gerando atrito desnecessário para configurar o expediente completo de um barbeiro. Item já registrado em `DEBITOS.md` como débito técnico de UX.

## Pontos afetados

- `web/app/(shell)/work-schedule/WorkScheduleView.tsx` — único arquivo de frontend afetado.
- `web/app/(shell)/work-schedule/WorkScheduleView.test.tsx` — teste ajustado ao novo comportamento.
- `DEBITOS.md` — remoção do item ao final, já que a demanda o resolve.

## Fora de escopo

- Sem mudança de contrato, API ou backend: o endpoint `PATCH /work-schedules/:userId/:weekday` já existente por dia é reaproveitado, disparado em paralelo para todos os dias ao clicar no botão único.
- Sem mudança de comportamento visível além da existência de um único botão de salvar no lugar dos 7 atuais.
