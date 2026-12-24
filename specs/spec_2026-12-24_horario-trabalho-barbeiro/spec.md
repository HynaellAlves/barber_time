# Spec — Horário de trabalho do barbeiro

## Origem

Segunda de uma sequência de specs encadeadas rumo à tela pública de agendamento: catálogo de serviços (pronta) → horário de trabalho do barbeiro (esta spec) → tela pública de marcação (com validação de conflito e disponibilidade).

## Objetivo

Criar o cadastro do expediente semanal de cada barbeiro: em quais dias da semana ele trabalha e em qual intervalo de horário. Esse expediente, nas specs seguintes, será cruzado com os agendamentos já marcados e a duração do serviço escolhido pra calcular a disponibilidade real oferecida na tela pública de marcação.

## Necessidade

Hoje não existe nenhum conceito de "expediente" no sistema. Sem ele, a tela pública de marcação (spec seguinte) só conseguiria evitar conflito com agendamentos já existentes, mas ofereceria qualquer horário do dia (inclusive madrugada, ou um dia que o barbeiro nem trabalha) como se estivesse livre.

## Decisões já alinhadas

- **Granularidade:** grade semanal fixa — um horário de início/fim por dia da semana (ex.: segunda 9h-18h, sábado 9h-13h, domingo sem expediente), repetindo toda semana indefinidamente. Sem data específica, sem exceções pontuais.
- **Sem intervalos:** cada dia de expediente tem um único intervalo contínuo (um horário de início e um de fim). Sem pausa no meio do expediente (ex.: almoço) nesta versão.
- **Quem gerencia:** tanto admin quanto o próprio barbeiro podem cadastrar/editar o expediente — mesmo padrão de RLS por ação × escopo (`*all`/`*own`) já usado na spec de catálogo de serviços.

## Pontos afetados

- `api/prisma/schema.prisma` + migration (novo model, provavelmente `WorkSchedule` ou `BarberSchedule` — nome exato a definir na Etapa 2).
- Novo módulo `api/src/` (model, rotas, contexto de RLS próprio, seguindo o padrão já estabelecido pros demais módulos: `with-*-context.ts`, `*-permission.guard.ts`, `*.controller.ts`, `*.module.ts`).
- Permissões novas no catálogo de permissões (seed), concedidas a ADMIN (`*all`) e BARBER (`*own`).
- `web/` — tela de gestão do próprio expediente, acessível tanto em `/admin` quanto pro barbeiro (mesmo padrão da tela de serviços).

## Fora de escopo

- Exceções pontuais (férias, feriado, falta) — fica pra uma spec futura, se necessário.
- Intervalos/pausas dentro do mesmo dia de expediente.
- Cálculo de disponibilidade cruzando expediente + agendamentos + duração de serviço, e a tela pública de marcação — spec seguinte da sequência.

## Pontos a detalhar na Etapa 2 (plan.md)

- Nome exato do model e como representar "dia da semana" (enum, inteiro 0-6, ou uma linha por dia existente apenas quando há expediente naquele dia vs. sempre 7 linhas com uma flag de "fechado").
- Granularidade exata das permissões, espelhando o esquema já usado em `services.*` (`readall/readown`, `createall/createown`, `editall/editown`).
- Como o acesso do barbeiro ao próprio expediente é restrito via `BarbershopUser`/`userId`, análogo ao padrão `withServiceContext`/`withUserContext`.
- Se cadastro é por barbeiro (um expediente vale em qualquer barbershop a que ele esteja vinculado) ou por barbeiro+barbershop (caso ele viesse a ter mais de um vínculo) — hoje um barbeiro só tem uma barbershop por design (ver `DEBITOS.md`), então provavelmente basta vincular ao barbeiro.
- Validação de sobreposição dentro do mesmo dia (não deveria ser possível ter duas linhas de expediente pro mesmo dia da semana do mesmo barbeiro).
