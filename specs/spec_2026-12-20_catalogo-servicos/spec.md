# Spec — Catálogo de serviços

## Origem

Primeira de uma sequência de specs encadeadas rumo à tela pública de agendamento: catálogo de serviços → horário de trabalho do barbeiro → tela pública de marcação (com validação de conflito e disponibilidade). Esta spec cobre só o catálogo de serviços.

## Objetivo

Criar o cadastro de serviços oferecidos por cada barbershop (ex: corte, barba), com nome, duração e preço. A duração de cada serviço é o dado que, nas specs seguintes, será usado pra calcular a disponibilidade real de horário do barbeiro (cruzando com o horário de trabalho dele e os agendamentos já marcados).

## Necessidade

Hoje não existe nenhum conceito de "serviço" no sistema — um agendamento não referencia nenhum serviço, e não há como saber quanto tempo uma marcação deveria durar além do que o cliente digita livremente. Pra calcular disponibilidade de verdade (spec futura), é preciso primeiro ter de onde vir essa duração.

## Decisões já alinhadas

- **Escopo:** cada barbershop tem seu próprio catálogo de serviços (nome/duração/preço podem variar entre unidades).
- **Campos:** nome, duração (necessária pro cálculo de disponibilidade) e preço (incluído já nesta primeira versão, mesmo sem fluxo de pagamento).
- **Quem gerencia:** tanto admin quanto barbeiro podem cadastrar/editar serviços.

## Pontos afetados

- `api/prisma/schema.prisma` + migration (novo model `Service`).
- Novo módulo `api/src/service/` (model, rotas, contexto de RLS próprio, seguindo o padrão já estabelecido pros demais módulos).
- Permissões novas no catálogo de permissões (seed), concedidas a ADMIN e BARBER.
- `web/` — tela(s) de gestão de serviços (provavelmente dentro de `/admin` e também acessível pro barbeiro).

## Fora de escopo

- Vincular o serviço a um agendamento (`Appointment.serviceId` ou equivalente) — fica pra uma spec futura, quando o fluxo de marcação for ajustado pra usar o catálogo.
- Cálculo de disponibilidade, horário de trabalho do barbeiro, tela pública de marcação — specs seguintes da sequência.
- Qualquer fluxo de pagamento (o preço é só informativo nesta etapa).

## Pontos a detalhar na Etapa 2 (plan.md)

- Granularidade exata das permissões (ex: `services.create`/`services.read`/`services.edit`/`services.delete`) e se todas são concedidas igualmente a ADMIN e BARBER, ou se alguma ação (ex: exclusão) fica restrita ao admin.
- Como o acesso do barbeiro é restrito à(s) barbershop(s) a que ele está vinculado (via `BarbershopUser`), análogo ao que já existe em `user.service.ts`.
