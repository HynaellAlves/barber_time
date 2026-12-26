# Plano técnico — Horário de trabalho: visão em lista + modal de edição por dia

## Estrutura

`WorkScheduleView.tsx` é reescrito removendo `WorkScheduleForm`/`WorkScheduleRow` (estado levantado + inputs inline) e voltando a um fluxo orientado a modal, análogo ao de `ScheduleView.tsx` (modo "Tabela") + `AppointmentDetailModal`:

- `WorkScheduleView`: mantém o seletor de barbeiro (admin) e o carregamento de `schedules`. Em vez de `WorkScheduleForm`, renderiza a lista de linhas (`WorkScheduleRow`, um `<div>` por dia, sem form/estado próprio) e controla `editingWeekday: string | null`.
- `WorkScheduleRow` (linha compacta, sem edição): mostra `WEEKDAY_LABELS[weekday]`, `Badge` "Aberto"/"Fechado" (`variant="success"`/`"neutral"`, mesmo padrão usado em Status nos outros detail modals), e se aberto, o intervalo de horário (`HH:mm – HH:mm`) + intervalo em minutos; botão de editar (`Pencil`, mesmo ícone/estilo usado em `ScheduleView.tsx`) que chama `onEdit(weekday)`.
- `WorkScheduleDetailModal` (novo componente, novo arquivo `WorkScheduleDetailModal.tsx`): recebe `schedule` (um `WorkSchedule`), `targetUserId`, `onClose`, `onSaved`. Estrutura igual aos demais detail modals (`Modal.Cabecalho`, `Modal.Corpo` com os campos — checkbox "Aberto"/switch, horário início/fim, intervalo em minutos — e `Modal.Rodape` com `Cancelar`/`Salvar`). `salvar()` faz um único `PATCH /api/work-schedules/:targetUserId/:weekday` com os campos editados, e ao suceder chama `onSaved(atualizado)` e `onClose()` (fecha o modal, sem passo intermediário — conforme já corrigido para os outros detail modals nesta sessão).

Não há mais `Promise.all`/salvamento de múltiplos dias de uma vez — cada modal edita e salva exatamente um dia, reaproveitando o endpoint já existente sem mudança de API.

## Arquivos alterados/criados

- `web/app/(shell)/work-schedule/WorkScheduleView.tsx`: reescrito (lista + estado `editingWeekday`).
- `web/app/(shell)/work-schedule/WorkScheduleDetailModal.tsx` (novo): modal de edição de um dia.
- `web/app/(shell)/work-schedule/WorkScheduleView.test.tsx`: reescrito — abre o modal de um dia (clicar no botão editar), altera o campo, clica "Salvar", confirma o `PATCH` disparado e o fechamento do modal.

## Validação planejada (Etapa 5)

- `npx tsc --noEmit` e `npx vitest run` em `web/`.
