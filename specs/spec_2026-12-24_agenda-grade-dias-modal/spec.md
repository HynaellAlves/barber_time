# Spec — Agenda do barbeiro em grade de dias com modal

Data: 2026-12-24

> Substitui a abordagem anterior desta mesma demanda (grade de horário com `react-big-calendar`), descartada antes da execução a pedido do dono do projeto.

## Ideia central

Reformular a tela "Minha agenda" (`web/app/(shell)/barber/ScheduleView.tsx`) para exibir os dias como quadrados fixos ocupando a tela (sem grade de horário/hora a hora). Ao clicar em um dia, abre um modal mostrando os agendamentos daquele dia.

## Objetivo

Simplificar a visualização da agenda: em vez de uma grade de horários (que será reavaliada depois, se necessário), mostrar os dias da semana/mês como blocos grandes e levar o detalhe (lista de agendamentos) para um modal ao clique, reaproveitando o componente `Modal` já existente no projeto (`web/app/components/Modal.tsx`).

## Necessidade

A grade de horário detalhada (seja a customizada atual ou a baseada em `react-big-calendar`) é mais complexa do que o necessário agora. O dono do projeto prefere, por ora, algo mais direto: quadrados de dia ocupando a tela, com o detalhe dos agendamentos reservado para o clique.

## Pontos afetados

- `web/package.json` — dependência `react-big-calendar` (+ `dayjs` como localizer), para reaproveitar a view de Mês pronta da lib.
- `web/app/(shell)/barber/ScheduleView.tsx` — reescrita para usar a view de Mês do `react-big-calendar` + modal próprio ao clicar em um dia.
- `web/app/globals.css` — import do CSS da lib + overrides visuais para alinhar aos tokens do projeto.
- `web/app/(shell)/barber/ScheduleView.test.tsx` — adaptação dos testes ao novo markup.
- Reaproveita `web/app/components/Modal.tsx`, já existente no projeto, para o detalhe dos agendamentos do dia.
- Mantém o fix de timezone (exibição em UTC literal) já estabelecido nesta tela.
- Não altera a origem dos dados (`GET /api/appointments`).

## Escopo confirmado

- Dias exibidos como quadrados fixos preenchendo a tela, usando a **view de Mês** do `react-big-calendar` (não é mais uma grade de horário/hora a hora).
- Clique em um dia abre um modal (componente `Modal` já existente) com a lista de agendamentos daquele dia.
- Grade de horário (view tipo calendário hora a hora) fica descartada por enquanto; pode ser retomada depois, em nova demanda, se o dono do projeto pedir.
