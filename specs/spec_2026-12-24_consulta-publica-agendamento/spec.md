# Spec: Tela pública de consulta de agendamento por código

## Objetivo

Criar uma rota pública (`/consulta`, sem guard) onde o cliente, sem login,
digita o código de localização recebido no momento da reserva e vê os
detalhes do seu agendamento: horário, barbearia, barbeiro, serviços
escolhidos e valor total.

## Necessidade

Hoje o backend já suporta essa consulta (`GET
/appointments/lookup/:code`, rota pública já existente), mas não existe
nenhuma tela no `web/` que a consuma — o código é gerado na criação do
agendamento, mas o cliente não tem como usá-lo ainda.

## Decisões confirmadas

- **Rota**: `/consulta`.
- **Identidade visual**: espelha a página de login (`web/app/login/`) —
  mesma fonte (`Bricolage Grotesque`, escopada à página), mesmo fundo em
  gradiente diagonal, mesmos ícones decorativos de barbearia/agendamento
  espalhados ao fundo. Mesmo padrão de card central (`border-border-subtle`,
  `bg-background/90`, `backdrop-blur-xl`).
- **Backend**: `GET /appointments/lookup/:code` é **estendido** nesta
  spec para incluir os serviços da reserva e o valor total, consumindo a
  tabela `AppointmentService` (criada na spec anterior, ainda sem uso
  real até agora) — select passa a incluir `services: { service: { name
  }, price }` (nomes a definir na Etapa 2) e a tela soma os preços pra
  mostrar o total.

## Fluxo da tela

- Campo de texto pro código + botão "Consultar".
- Resultado (mesma tela, sem navegar): horário (data + hora de início/fim),
  nome da barbearia, nome do barbeiro, lista de serviços com preço de
  cada um, e o total.
- Código não encontrado: mensagem de erro amigável, sem navegar, no mesmo
  padrão visual de erro já usado no formulário de login
  (`text-red-500`, mesma posição relativa ao formulário).

## Fora de escopo

- Qualquer ação a partir da consulta (cancelar, remarcar) — só leitura.
- A tela de marcação em si (escolher serviço/barbeiro/data/horário) — é
  uma spec futura separada, ainda maior, que vai reaproveitar a mesma
  identidade visual.
- Qualquer mudança em `POST /appointments` — já tratado na spec anterior.
- Link de volta para a home/landing — a decidir na Etapa 2 se faz sentido
  ter um "voltar" ou deixar a tela isolada.

## Pontos afetados

- `api/src/appointment/appointment.service.ts` — estender
  `findByLookupCode`.
- `web/app/consulta/page.tsx` (novo) — página pública, mesmo padrão de
  divisão usado em `/login` (server component fazendo nada de especial
  aqui, já que não há sessão pra checar — provavelmente só client
  component direto, a confirmar na Etapa 2).
- `web/app/api/appointments/lookup/[code]/route.ts` (novo) — rota interna
  do Next espelhando o padrão já usado por outras chamadas à API (ex.:
  `web/app/api/auth/me/route.ts`), já que o `web/` sempre intermedia
  chamadas à API via suas próprias rotas internas, nunca chama a API
  Nest diretamente do client.

## Decisões confirmadas (continuação)

- Formato de data/hora: `30/12/2026, 10:00 às 10:30`.
- Sem `useRouter`/navegação — tudo em estado local na mesma tela (mostra
  formulário, depois o resultado, sem trocar de rota).
- Link de volta para `/` (home/landing), consistente com o fato de
  `/consulta` fazer parte do fluxo público do site, igual `/login`.
