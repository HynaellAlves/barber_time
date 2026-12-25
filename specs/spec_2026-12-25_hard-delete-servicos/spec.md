# Spec: Hard delete de serviços (com snapshot em AppointmentService)

## Contexto

`Service` hoje só tem soft delete (`deactivatedAt`). A tabela
`AppointmentService` tem uma FK `serviceId → Service.id` com
`onDelete: Restrict`, então um `DELETE` real em `Service` falha sempre
que o serviço já foi usado em algum agendamento — o que é quase sempre,
dado o uso real do sistema.

`AppointmentService.price` **já é um snapshot** (gravado no momento da
criação do agendamento, não vem de join). Só falta `name` e
`durationMinutes`, que hoje são lidos ao vivo via
`include('service', (s) => s.select('name'))` em
`api/src/appointment/appointment.service.ts` (`findByLookupCode`), e
exibidos em `web/app/consulta/ConsultaForm.tsx` (`s.service.name`).
Esse é o **único** ponto do sistema (back e front) que depende da FK
viva — confirmado por busca completa no repo.

Aproveitando a migração do contrato, também entra nesta spec uma coluna
`paymentMethod` em `AppointmentService`, nula por enquanto. Ainda não
existe uma tabela de métodos de pagamento — essa coluna só abre espaço
no schema para quando ela existir; nenhuma lógica de pagamento é
implementada agora.

## Objetivo

1. Completar o snapshot de `AppointmentService` (`name`,
   `durationMinutes`), desacoplando o histórico de agendamentos da
   existência contínua do `Service`.
2. Trocar a FK `AppointmentService.serviceId → Service` de
   `onDelete: Restrict` para `onDelete: SetNull` (nullable), permitindo
   excluir um `Service` mesmo com histórico de uso, sem quebrar nada.
3. Implementar hard delete de `Service` (endpoint + UI), registrado em
   auditoria.
4. Unificar as rotas de desativar/reativar serviço em um único
   endpoint, já que hoje são duas rotas redundantes com a mesma
   permissão (`editall`/`editown`).
5. Adicionar a coluna `paymentMethod` (nula) em `AppointmentService`,
   preparando o terreno para uma futura tabela de métodos de pagamento
   (fora de escopo aqui — só a coluna).

## Decisões confirmadas com o dono

- **Pré-condição do hard delete**: nenhuma — pode excluir um serviço
  ativo ou desativado, direto. A desativação continua existindo como
  opção separada (não é um passo obrigatório antes do delete).
- **Quem pode excluir**: novas permissões `services.deleteall` /
  `services.deleteown`. `ADMIN` ganha automaticamente (como qualquer
  permissão nova do catálogo, exceto `home.*`). `BARBER` também ganha
  `services.deleteown` (adicionado à lista de permissões próprias do
  perfil, ao lado de `services.editown`).
- **Unificação deactivate/reactivate**: uma única rota
  (`PATCH /services/:id/status`, corpo `{ active: boolean }`) substitui
  `POST /services/:id/deactivate` e `POST /services/:id/reactivate`.
  Os métodos `ServiceService.deactivate()`/`.reactivate()` **continuam
  existindo como estão** (sem SELECT extra) — o controller só decide
  qual chamar com base no `active` do corpo da requisição, e loga
  `DEACTIVATE`/`REACTIVATE` de acordo (sem precisar comparar
  antes/depois no banco, já que a intenção vem explícita no request).
- **Granularidade de auditoria**: mantém `DEACTIVATE`/`REACTIVATE`
  distintos no log, decidido pelo controller (não pelo service).

## Escopo

### Banco / contrato
- `AppointmentService`: novas colunas `name String` e
  `durationMinutes Int` (snapshot, preenchidas na criação do
  agendamento, nunca mais alteradas depois).
- `AppointmentService`: nova coluna `paymentMethod String?` (nula,
  sem default, não preenchida em lugar nenhum por enquanto — nenhum
  código grava ou lê esse campo nesta spec).
- Sem backfill: `name`/`durationMinutes` ficam `String?`/`Int?`
  (opcionais) e nulos nas linhas existentes de `AppointmentService`.
  Só agendamentos criados a partir desta mudança passam a ter o
  snapshot preenchido. O dono vai limpar manualmente os agendamentos
  antigos no banco antes do deploy (ligado a um hard delete futuro,
  separado, na tabela `Appointment`), então o `NULL` nos registros
  antigos não chega a aparecer na tela de consulta em produção. Nenhum
  fallback/join extra é adicionado no código por causa disso.
- FK `AppointmentService.serviceId`: `onDelete: Restrict` →
  `onDelete: SetNull`; coluna `serviceId` passa a ser opcional (`String?`).
- Nova policy `policy_delete` em `Service` (`service_delete_all` /
  `service_delete_own`), espelhando exatamente o padrão de
  `service_update_all`/`service_update_own`, trocando a permissão
  checada para `services.deleteall`/`services.deleteown`.

### Backend (`api/`)
- `src/appointment/appointment.service.ts`:
  - `create()`: ao montar os registros de `AppointmentService`, incluir
    `name: service.name, durationMinutes: service.durationMinutes`
    junto do `price` que já é gravado hoje.
  - `findByLookupCode()`: trocar `include('service', (s) => s.select('name'))`
    por selecionar `name`/`durationMinutes` direto de
    `AppointmentService` (sem depender do join).
- `src/service/service.service.ts`: novo método `hardDelete(id, permissions, userId)`,
  seguindo o mesmo padrão de `deactivate`/`reactivate`
  (`withServiceContext` + `.deleteFirst()`), lançando `NotFoundException`
  se não encontrar.
- `src/service/service.controller.ts`:
  - Substitui `@Post(':id/deactivate')` + `@Post(':id/reactivate')` por
    um único `@Patch(':id/status')` recebendo `{ active: boolean }`,
    chamando `serviceService.reactivate()` ou `.deactivate()` conforme o
    valor, e logando `REACTIVATE`/`DEACTIVATE` no audit de acordo.
  - Novo `@Delete(':id')`, chamando `hardDelete()` e logando `'DELETE'`.
- `src/service/service-permission.guard.ts`:
  - Remove o regex especial para `deactivate|reactivate` (não é mais
    necessário: a nova rota é `PATCH`, já mapeada para `edit` pela regra
    genérica existente).
  - Adiciona `DELETE: 'delete'` em `ACTION_BY_METHOD`.
- `src/seed.ts`:
  - Novas entradas no catálogo: `services.deleteall`, `services.deleteown`.
  - Adiciona `'services.deleteown'` à lista `barberOwnKeys` do perfil
    `BARBER`.

### Frontend (`web/`)
- `app/api/services/[id]/deactivate/route.ts` e
  `app/api/services/[id]/reactivate/route.ts`: removidos, substituídos
  por `app/api/services/[id]/status/route.ts` (export `PATCH`,
  encaminha `{ active }` para o backend).
- `app/api/services/[id]/route.ts`: adiciona export `DELETE`,
  encaminhando para `DELETE /services/:id` no backend.
- `app/(shell)/services/ServiceActions.tsx`:
  - `deactivate()`/`reactivate()` passam a chamar o endpoint `/status`
    unificado.
  - Novo botão "Excluir permanentemente" (variant danger, ícone de
    lixeira), sempre visível para quem tem `services.deleteall`/`deleteown`
    (ativo ou desativado), com `ConfirmModal` deixando claro que a ação
    é irreversível.
- `app/consulta/ConsultaForm.tsx`: troca `s.service.name` por `s.name`
  (lendo o snapshot, não o join).

### Testes
- `api/src/appointment/appointment.service.spec.ts`: cobre o snapshot
  de `name`/`durationMinutes` na criação e na leitura por lookup code.
- `api/src/service/service.service.spec.ts`: cobre `hardDelete`.
- `api/src/service/service-permission.guard.spec.ts`: cobre o novo
  mapeamento de `DELETE` e a rota `PATCH .../status`.
- `web/app/consulta/ConsultaForm.test.tsx`: ajusta mocks para o novo
  formato de resposta (`s.name` em vez de `s.service.name`).
- Novo teste para `ServiceActions.tsx` cobrindo o botão de exclusão
  permanente (não existia teste antes para esse arquivo).

## Fora de escopo

- Hard delete em outras entidades (barbearia, usuário, etc.) — só
  `Service` nesta spec, apesar do pedido original mencionar "algumas
  listagens"; as demais entram em demandas futuras separadas.
- Mudanças de UX em `NewServiceModal.tsx` (criação) — não afetado.
- Qualquer alteração na tabela `BarbershopUser`/`Barbershop` RLS.
- Tabela de métodos de pagamento, FK, UI de seleção ou qualquer lógica
  que leia/grave `paymentMethod` — só a coluna nula é criada agora.
