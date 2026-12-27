# Plano técnico — `Table`/`TableRow`: variante "lista"

## API

`Table` e `TableRow` passam a usar um `TableContext` (padrão igual ao `ModalContext` de `Modal.tsx`), pra `TableRow` saber a variante sem precisar repeti-la em toda linha.

- `Table`: ganha `variante?: "tabela" | "lista"` (default `"tabela"`, preserva comportamento atual sem mudança). `headers` vira opcional (só faz sentido em `"tabela"`). Provê `variante` via `TableContext.Provider`. Em `"lista"`, renderiza um `<div className="flex flex-col gap-2">` em vez de `<table>`.
- `TableRow`: lê a variante do contexto. Em `"tabela"` (default), comportamento idêntico ao atual (`<tr>`). Em `"lista"`: se `onClick` for passado, renderiza um `<button type="button">` ocupando a linha inteira clicável (mesmo padrão já adotado em `WorkScheduleRow`); se não, renderiza um `<div>` estático (mesmo padrão das linhas de `ScheduleView.tsx` com botões de ação internos). Ambos com o estilo de card já usado nos três lugares: `flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-muted-bg p-3`. Ganha também um `className?: string` opcional, pra ajustes pontuais (ex.: `flex-col` no card do dia selecionado do modal de agendamentos, que empilha em vez de ficar lado a lado).
- Both arquivos precisam de `"use client"` (contexto React exige Client Component).

## Arquivos alterados

- `web/app/components/Table.tsx`: adiciona `TableContext`, prop `variante`, `headers` opcional, renderização condicional.
- `web/app/components/TableRow.tsx`: lê o contexto, renderização condicional (`tr` vs `button`/`div`), prop `className` opcional.
- `web/app/(shell)/work-schedule/WorkScheduleView.tsx`: `WorkScheduleRow` passa a usar `<Table variante="lista"><TableRow onClick={onEdit}>...</TableRow></Table>` no lugar do `<button>` manual, mantendo o conteúdo interno (dia, badge, resumo de horário) igual.
- `web/app/(shell)/barber/ScheduleView.tsx`: os dois blocos de cards da visão "Tabela" (lista principal `sortedAppointments` e lista do modal `selectedDayAppointments`) passam a usar `Table variante="lista"` + `TableRow` (sem `onClick`, já que os botões de editar/excluir ficam dentro da linha), mantendo o conteúdo interno igual.
- `web/app/components/Table.test.tsx`/`TableRow.test.tsx` (se existirem) ou novos testes: cobrir a variante `"lista"`.
- `web/app/(shell)/work-schedule/WorkScheduleView.test.tsx`: sem mudança de asserção esperada (mesmo `aria-label`/texto), só a estrutura DOM interna muda.

## Validação planejada (Etapa 5)

- `npx tsc --noEmit` e `npx vitest run` em `web/`.
