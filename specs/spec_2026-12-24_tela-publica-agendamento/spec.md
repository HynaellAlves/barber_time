# Spec: Tela pública de realização de agendamento

Data: 2026-12-24

## Ideia central

Hoje o cliente só consegue criar um agendamento via chamada direta a `POST /appointments` (não há tela). Esta spec cria a tela pública `/agendar`, onde o cliente escolhe barbearia, barbeiro, serviços e horário, preenche seus dados e confirma o agendamento — reaproveitando a rota de criação já existente.

## Objetivo

Permitir que qualquer visitante, sem login, agende um horário em uma barbearia cadastrada, do início (escolha da barbearia) ao fim (confirmação com código de localização), direto pela web.

## Necessidade

A landing page já linka para `/agendar` (adicionado nesta sessão) e para `/consulta` (já existe). Falta a tela de agendamento em si e, para ela funcionar, rotas públicas de consulta que hoje só existem autenticadas para o painel admin.

## Pontos afetados

### Backend (`api/`)

Hoje todas as rotas de `barbershops`, `services` e `users` (barbeiros) exigem login (`JwtAuthGuard`), pensadas para o painel administrativo. A tela pública precisa de dados equivalentes, porém sem autenticação e com volume de informação reduzido (não expõe tudo que o painel expõe). Novas rotas públicas a avaliar na Etapa 2:

- Listar barbearias ativas (id, nome).
- Listar barbeiros ativos de uma barbearia (id, nome).
- Listar serviços ativos de uma barbearia (id, nome, duração, preço).
- Calcular horários disponíveis de um barbeiro em uma data, considerando `WorkSchedule` do dia da semana, `slotIntervalMinutes` do barbeiro (`BarbershopUser`), agendamentos já existentes que colidem e a soma das durações dos serviços selecionados.

A rota `POST /appointments` já existe e já aceita `serviceIds` — não deve ser alterada nesta spec, apenas consumida pela nova tela.

### Frontend (`web/`)

- Nova página `web/app/agendar/page.tsx` (pública, identidade visual compartilhada com `/login` e `/consulta`).
- Componente(s) cliente para o fluxo em etapas: barbearia → barbeiro → serviços → data/horário → dados do cliente → confirmação (exibindo o `lookupCode` e link para `/consulta`).
- Novas rotas internas `web/app/api/...` espelhando o padrão já usado (proxy para o backend), para cada nova consulta pública criada no back.

## Fora de escopo

- Qualquer alteração em `POST /appointments` ou no fluxo de `/consulta` já existentes.
- Pagamento (Pix ou outro) — fica para spec futura.
- Qualquer tela autenticada/admin.
- Cancelamento ou reagendamento.
