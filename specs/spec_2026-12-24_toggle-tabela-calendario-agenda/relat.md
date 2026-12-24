# Relatório (Etapa 5): Toggle tabela/calendário na agenda do barbeiro

## Resumo

Implementado conforme spec.md e plan.md, sem desvios de escopo.

## Arquivos alterados

- `web/app/(shell)/barber/ScheduleView.tsx`
- `web/app/(shell)/barber/ScheduleView.test.tsx`

Nenhum outro arquivo tocado (confirmado via `git status --short`).

## O que foi feito

- Estado `viewMode: "calendar" | "table"` (inicial `"calendar"`, sem
  persistência), conforme decisão confirmada na Etapa 1.
- Segmented control "Calendário"/"Tabela" acima do conteúdo, visível
  apenas fora dos estados de loading/erro/vazio.
- Nova view de tabela: lista cronológica plana (`sortedAppointments`,
  derivada de `events` já memoizado, ordenada por `start` crescente),
  reaproveitando o mesmo cartão visual do modal de dia, com data
  (`DD/MM/YYYY`) adicionada por cobrir vários dias.
- View de calendário existente (grade de mês + modal de dia) mantida
  sem alterações.
- `ACTIVE_CLASS`/`INACTIVE_CLASS` novos, usando os tokens de design já
  citados no plano (`--color-brand` para o botão ativo).

## Verificação (independente, re-executada pelo assistente)

- `npx tsc --noEmit` (workspace web): sem erros.
- `npx vitest run` (workspace web): **22 arquivos de teste, 110 testes,
  todos passando** (108 anteriores + 2 novos no `ScheduleView.test.tsx`
  cobrindo a alternância tabela↔calendário).
- `git status --short`: apenas os 2 arquivos acima modificados; nenhum
  commit, nenhum push.

## Desvios

Nenhum desvio de escopo. Único detalhe de implementação decidido pelo
agente (não coberto literalmente pelo plano, apenas a nomenclatura das
constantes): os valores exatos de `ACTIVE_CLASS`/`INACTIVE_CLASS`,
consistentes com os tokens de design já usados no restante do arquivo.
