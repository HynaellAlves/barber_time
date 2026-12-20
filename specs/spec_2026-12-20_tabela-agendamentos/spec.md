# Spec: Tabela de agendamentos

## Objetivo

Criar a primeira estrutura de dados de agendamento do sistema: a tabela (model Prisma) que representa um horário marcado, servindo de base para o fluxo de marcação que vai preencher a tela de agenda do barbeiro (já existente, mas hoje vazia).

## Necessidade

A visão de barbearia criada anteriormente tem uma tela de agenda estrutural (navegação por dia/semana), mas sem nenhum dado real de agendamento — não existe hoje nenhuma tabela que represente um horário marcado. Esta spec cria essa base.

## Características do agendamento

- **Tenant**: cada agendamento pertence a uma `Barbershop` (o tenant já existente no sistema).
- **Barbeiro**: cada agendamento é vinculado a um `User` com role `BARBER` (o profissional que vai atender).
- **Horário**: início e fim do agendamento.
- **Sem cadastro de cliente**: o sistema não terá uma tabela de clientes. Os agendamentos são avulsos — qualquer pessoa marca um horário sem conta prévia no sistema. Por isso, o agendamento guarda os dados do cliente diretamente: nome, telefone e email.
- **Código de localização**: cada agendamento gera um código único (no estilo de código de compra de ingresso de cinema/show), que o cliente usa depois para localizar ou confirmar o agendamento, sem precisar estar autenticado.
- **Sem serviço**: esta primeira versão não referencia nenhum serviço (corte, barba etc.) — fica para quando existir cadastro de serviços.
- **Sem status**: esta primeira versão não tem campo de status (confirmado/cancelado) — todo agendamento criado é considerado válido. Cancelamento/confirmação ficam para uma spec futura.

## Divisão em frentes

Esta spec é executada em duas frentes sequenciais, compartilhando o mesmo `spec.md`/`plan.md`, mas com `relat.md` separado por frente (ex: `relat-frente-1-model.md`, `relat-frente-2-rotas.md`):

1. **Model**: a tabela de agendamento em si (model Prisma + migration).
2. **Rotas**: endpoints de API para criar e consultar agendamentos.

## Fora de escopo (fica para specs futuras)

- Cadastro de serviços e vínculo do agendamento a um serviço.
- Status do agendamento (confirmado/cancelado) e o fluxo de cancelamento via código.
- Qualquer tela de marcação de horário pelo cliente (frontend).
- Qualquer tela no admin ou na visão de barbearia que já consuma os dados reais de agendamento (fica para conectar a tela de agenda já existente, em spec futura).
