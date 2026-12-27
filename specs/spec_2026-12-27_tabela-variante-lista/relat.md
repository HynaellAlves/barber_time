# Relatório de validação — `Table`/`TableRow`: variante "lista"

## O que foi planejado vs. o que foi feito

Executado conforme `plan.md`, sem desvios:

- `web/app/components/Table.tsx`: adicionado `TableContext` + prop `variante` (default `"tabela"`, preserva comportamento atual); `headers` opcional; em `"lista"` renderiza `<div className="flex flex-col gap-2">` em vez de `<table>`.
- `web/app/components/TableRow.tsx`: lê a variante do contexto; em `"lista"` renderiza `<button>` (com `onClick`) ou `<div>` (sem), card com `rounded-xl border border-border-subtle bg-muted-bg p-3`; ganhou `className` opcional, que **substitui** (em vez de só complementar) o layout padrão (`flex items-center justify-between gap-2`) quando precisa de um arranjo diferente — usado pelo card empilhado do modal de dia selecionado de `ScheduleView.tsx` (`className="flex flex-col gap-2"`).
- `web/app/(shell)/work-schedule/WorkScheduleView.tsx`: `WorkScheduleRow` migrado pra `Table variante="lista"` + `TableRow onClick`.
- `web/app/(shell)/barber/ScheduleView.tsx`: os dois cards da visão "Tabela" migrados (lista principal sem `onClick`, já que os botões de editar/excluir ficam dentro da linha; modal de dia selecionado com `className="flex flex-col gap-2"`).

Um ajuste não previsto no plano original: o plano assumia que o `className` de `TableRow` seria só um complemento ao layout padrão, mas isso geraria classes Tailwind conflitantes (`items-center`/`items-start` junto de `flex-col`) sem garantia de qual prevalece. Resolvido fazendo `className`, quando informado, substituir o layout padrão em vez de só concatenar.

## Testes

- Web: `npx tsc --noEmit` limpo; `npx vitest run` → **123/123 passando, 24 arquivos** (cobertura indireta via `WorkScheduleView.test.tsx` e `ScheduleView.test.tsx`, sem teste dedicado novo pro `Table`/`TableRow`).
- API: não afetada (sem mudança de backend) — não executada novamente.

## Segurança, quebras e vulnerabilidades

- `variante` default `"tabela"` preserva 100% o comportamento das 6 telas que já usavam `Table`/`TableRow` (serviços, usuários, barbearias, perfis, permissões, auditoria) — confirmado pelos 123/123 testes passando sem ajuste nelas.
- Sem mudança de contrato, API, RLS ou dependências.
- `Table.tsx`/`TableRow.tsx` já eram efetivamente client-side (consumidos só por Client Components); `"use client"` explícito não muda comportamento de execução.

## Conclusão

Demanda concluída conforme planejado, com um ajuste de API (`className` substitui em vez de complementar) documentado acima. Sem achados pendentes.
