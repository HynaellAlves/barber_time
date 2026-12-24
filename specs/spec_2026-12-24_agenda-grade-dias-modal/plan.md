# Plan — Agenda do barbeiro em grade de dias com modal

## Dependências

- `react-big-calendar@^1.20.0` em `web/package.json` (já autorizado pelo dono do projeto, reaproveitando a view de Mês pronta da lib em vez de calcular os dias do mês na mão).
- `dayjs` como dependência direta, usado como localizer (`dayjsLocalizer`) — evita somar `date-fns` já que `react-big-calendar` depende de `dayjs` internamente.
- `@types/react-big-calendar` como devDependency (a lib não publica seus próprios tipos TS).
- Import do CSS padrão da lib (`react-big-calendar/lib/css/react-big-calendar.css`) via `web/app/globals.css`.

## `web/app/(shell)/barber/ScheduleView.tsx`

Reescrita completa do componente:

1. **Localizer**: `dayjsLocalizer(dayjs)` com `dayjs.locale("pt-br")`.
2. **View única**: `views={["month"]}`, `view="month"` fixo (sem seletor de Dia/Semana — já que a tela agora é só a grade de mês). O toolbar padrão da lib continua mostrando navegação Anterior/Hoje/Próximo e o rótulo do mês.
3. **Conversão de horário**: mantém a técnica já usada no projeto — `toDisplayDate(iso)` lê os componentes em UTC do `Date` armazenado e monta um `Date` local com os mesmos números, para a lib (que trabalha com `Date` local) posicionar o evento no dia certo e exibir o horário como dígito literal em UTC, independente do fuso do navegador.
4. **Clique no dia → modal**: `selectable` habilitado; `onSelectSlot` abre um modal com os agendamentos do dia clicado. `onSelectEvent` (clique em um evento específico dentro do quadrado do dia) aciona o mesmo handler, usando a data do evento clicado — assim tanto clicar no quadrado vazio quanto clicar em um evento especificamente abrem o mesmo modal daquele dia.
5. **Modal de detalhe do dia**: reaproveita `web/app/components/Modal.tsx` (`variante="visualizacao"`):
   - `Modal.Cabecalho` com a data formatada (ex: "Segunda-feira, 22 de dezembro").
   - `Modal.Corpo` com a lista de agendamentos do dia (ordenados por horário), cada item mostrando horário de início–fim, nome e telefone do cliente — mesmo conteúdo que já existia na antiga view "Dia".
   - Estado vazio ("Nenhum agendamento neste dia") quando o dia clicado não tem agendamentos.
6. **Conteúdo do evento no quadrado do dia**: `components.event` customizado e compacto, mostrando só o horário + nome do cliente (truncado), já que o detalhe completo fica no modal.
7. **Estados de loading/erro/lista vazia**: mantidos como hoje (cards centrados), só a renderização do calendário em si muda.
8. **Estilização**: container com `rounded-2xl border border-border-subtle bg-muted-bg p-3` (padrão já usado na tela) e overrides de CSS escopados (`.schedule-calendar`) em `globals.css` para alinhar cores da lib aos tokens do projeto (`--color-brand`, `--color-border-subtle`, etc.), sem alterar o restante do arquivo.
9. A busca dos dados (`GET /api/appointments` via `apiFetch`) permanece idêntica.

## `web/app/(shell)/barber/ScheduleView.test.tsx`

- Mantém a estrutura atual (mock de `apiFetch`, fake timers com `shouldAdvanceTime: true`, `vi.setSystemTime`).
- Adapta os testes existentes: em vez de checar o texto do horário direto na tela, simula o clique no dia (ou no evento) e verifica que o modal exibe o agendamento com o horário correto em UTC literal — preservando a cobertura de regressão de timezone e agrupamento por dia.
- Se o `react-big-calendar` disparar chamadas a APIs do DOM não implementadas pelo jsdom (ex. `getBoundingClientRect`), adicionar stubs mínimos apenas em `vitest.setup.ts`, somente se necessário.

## Fora de escopo

- Nenhuma alteração em `api/` ou no formato de dados retornado por `GET /api/appointments`.
- Sem views de Dia/Semana (ficam descartadas por enquanto, conforme já definido na spec).
- Nenhuma funcionalidade de criar/editar/arrastar agendamento pelo calendário (somente visualização).
