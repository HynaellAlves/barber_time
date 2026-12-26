# Plano técnico — Horário de trabalho com botão único de salvamento

## Abordagem

`WorkScheduleView.tsx` tinha o estado de cada dia (`closed`, `startTime`, `endTime`, `slotIntervalMinutes`) isolado dentro do próprio componente `WorkScheduleRow`, cada um com seu `useState` e sua própria chamada `PATCH` e botão "Salvar".

A mudança levanta esse estado para o componente pai (`WorkScheduleForm`, novo, entre `WorkScheduleView` e `WorkScheduleRow`), guardado como `Record<weekday, RowState>`. `WorkScheduleRow` vira um componente controlado puro: recebe `row` e `onChange`, sem estado próprio nem chamada de API.

Um único botão "Salvar", no rodapé do formulário, dispara `salvar()`: faz `Promise.all` de um `PATCH /api/work-schedules/:userId/:weekday` por dia (reaproveitando o endpoint existente, sem mudança de API), usando o estado atual de cada linha. Loading único (`saving`) cobre todas as chamadas.

Em caso de qualquer falha (`res.ok === false` em algum dos resultados), mostra um único toast de erro genérico; em sucesso total, um único toast de sucesso — sem tentar identificar qual dia falhou especificamente (fora de escopo, nenhuma mudança de API retorna detalhe por dia).

## Arquivos alterados

- `web/app/(shell)/work-schedule/WorkScheduleView.tsx`:
  - `WorkScheduleView`: troca o `.map` de `WorkScheduleRow` por um único `WorkScheduleForm`.
  - Novo componente `WorkScheduleForm`: estado `rows: Record<string, RowState>`, inicializado a partir de `schedules`; `updateRow(weekday, changes)` faz merge parcial; `salvar()` dispara os PATCHs em paralelo; renderiza um `WorkScheduleRow` por dia + botão "Salvar" único no fim.
  - `WorkScheduleRow`: vira componente controlado (`row`, `onChange`), sem `useState` nem `apiFetch` próprios.
- `web/app/(shell)/work-schedule/WorkScheduleView.test.tsx`: ajuste mínimo — `apiFetchMock.mockResolvedValueOnce` → `mockResolvedValue` (agora há potencialmente mais de uma chamada por clique no botão único, mesmo que neste teste específico haja só 1 dia).
- `DEBITOS.md`: remoção do item "Horário de trabalho salva dia por dia, sem um botão único" ao final da Etapa 5.

## Validação planejada (Etapa 5)

- `npx tsc --noEmit` e `npx vitest run` em `web/`.
