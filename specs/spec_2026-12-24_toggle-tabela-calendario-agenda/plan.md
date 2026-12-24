# Plano: Toggle tabela/calendário na agenda do barbeiro

## 1. Estado

Em `ScheduleView.tsx`, adicionar:

```ts
const [viewMode, setViewMode] = useState<"calendar" | "table">("calendar");
```

Sem persistência (localStorage/query string), por decisão confirmada.

## 2. Toggle (UI)

Logo acima do bloco que hoje renderiza o calendário (dentro do mesmo
`<div className="flex flex-col gap-6">`, antes do bloco condicional de
loading/erro/vazio/conteúdo), adicionar um segmented control simples
com dois botões, reutilizando os tokens de design já usados no projeto
(`border-border-subtle`, `bg-muted-bg`, `--color-brand`):

```tsx
<div className="flex w-fit gap-1 rounded-xl border border-border-subtle bg-muted-bg p-1">
  <button
    type="button"
    onClick={() => setViewMode("calendar")}
    className={viewMode === "calendar" ? ACTIVE_CLASS : INACTIVE_CLASS}
  >
    Calendário
  </button>
  <button
    type="button"
    onClick={() => setViewMode("table")}
    className={viewMode === "table" ? ACTIVE_CLASS : INACTIVE_CLASS}
  >
    Tabela
  </button>
</div>
```

O toggle fica visível em todos os estados exceto loading/erro (mantém
os early-returns atuais para esses dois casos, já que não há dado para
alternar a visualização). No estado vazio, o toggle pode ficar oculto
também, pois não há lista para mostrar de nenhuma forma — mantém o
early-return atual de "Nenhum agendamento ainda." sem o toggle.

## 3. Nova view de tabela

Reaproveitar `events` (já memoizado, já convertido via `toDisplayDate`)
em vez de derivar de novo de `appointments`:

```ts
const sortedAppointments = useMemo(
  () =>
    [...events]
      .sort((a, b) => (a.start as Date).getTime() - (b.start as Date).getTime())
      .map((e) => e.appointment),
  [events],
);
```

Renderização (quando `viewMode === "table"`):

```tsx
<div className="flex flex-col gap-2">
  {sortedAppointments.map((a) => (
    <div
      key={a.id}
      className="flex items-center justify-between rounded-xl border border-border-subtle bg-muted-bg p-3"
    >
      <div className="flex flex-col">
        <span className="text-sm font-bold text-foreground">{a.clientName}</span>
        <span className="text-xs text-muted-foreground">{a.clientPhone}</span>
      </div>
      <div className="flex flex-col items-end">
        <span className="text-xs text-muted-foreground">
          {dayjs(toDisplayDate(a.startAt)).format("DD/MM/YYYY")}
        </span>
        <span className="text-sm font-medium text-foreground">
          {formatTime(toDisplayDate(a.startAt))} – {formatTime(toDisplayDate(a.endAt))}
        </span>
      </div>
    </div>
  ))}
</div>
```

Isso reaproveita exatamente o mesmo cartão visual já usado no modal de
dia (mesmas classes), só adicionando a data por extenso já que a tabela
cobre vários dias ao mesmo tempo (o modal não precisa, pois já está
restrito a um dia).

## 4. Estrutura final do render

```
loading? -> igual a hoje (sem toggle)
error? -> igual a hoje (sem toggle)
appointments.length === 0 -> igual a hoje (sem toggle)
else:
  <toggle />
  {viewMode === "calendar" ? <bloco calendário atual> : <bloco tabela novo>}
  {modal de dia, só relevante/alcançável a partir do calendário}
```

O modal de dia (`selectedDay`) só é aberto por `onSelectSlot`/
`onSelectEvent` do `react-big-calendar`, então continua existindo sem
mudanças — na view de tabela ele simplesmente nunca é acionado (não há
necessidade de dar clique na linha da tabela para abrir o modal, pois a
tabela já mostra tudo que o modal mostraria, por decisão de escopo:
"listagem simples").

## 5. Testes

Atualizar `ScheduleView.test.tsx`:
- Teste novo: clicar no botão "Tabela" e confirmar que a lista
  cronológica aparece com os agendamentos esperados (reaproveitar os
  dados de mock já existentes no arquivo).
- Teste novo: confirmar que o calendário desaparece quando "Tabela"
  está ativo, e volta ao clicar em "Calendário" novamente.
- Testes existentes (grade de mês, modal de dia) continuam passando
  sem alteração, pois view inicial continua sendo "calendar".

## 6. Verificação

- `tsc --noEmit` e `eslint`/`oxlint` do frontend, limpos.
- `vitest run` do frontend, 100% passando (incluindo os 2 testes novos).
- Teste manual visual não é possível neste ambiente (sem browser), mas
  a revisão de código cobre a lógica de alternância.
