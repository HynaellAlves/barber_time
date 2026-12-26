# Plano técnico — Editar agendamento

## Frente 1 — Ajustar `create()` (pré-requisito)

### 1.1. Checagem de conflito de horário — como vai funcionar

Objetivo: impedir que dois agendamentos do mesmo barbeiro tenham
intervalos `[startAt, endAt)` que se sobrepõem.

**Fórmula de sobreposição.** Dois intervalos `[a.startAt, a.endAt)` e
`[b.startAt, b.endAt)` se sobrepõem quando `a.startAt < b.endAt AND
b.startAt < a.endAt`. É a mesma fórmula que já existe em
`public-booking.service.ts:111-114` (`findAvailability`), usada hoje só
pra filtrar horários disponíveis mostrados ao cliente — nunca para
bloquear a criação em si. Vamos extrair essa checagem pra um lugar
reaproveitável e passar a aplicá-la de verdade no momento de gravar.

**Novo método privado**, em `api/src/appointment/appointment.service.ts`:

```ts
private async hasOverlap(
  barberId: string,
  startAt: Date,
  endAt: Date,
  excludeAppointmentId?: string,
): Promise<boolean> {
  const candidatos = await withPublicBooking(this.prisma, (tx) =>
    tx.orm.public.Appointment
      .where((a, { fns }) => fns.and(a.barberId.eq(barberId), a.startAt.lt(endAt), a.endAt.gt(startAt)))
      .select('id')
      .all(),
  );
  return candidatos.some((c) => c.id !== excludeAppointmentId);
}
```

- Usa `withPublicBooking` (já existe, já usado por `findAvailability`)
  pra ter uma leitura de `Appointment` liberada pela RLS
  (`appointment_select_public_booking`), já que `create()` é rota pública
  sem contexto de permissão/identidade — mesma necessidade que o
  cálculo de disponibilidade já tinha.
- `excludeAppointmentId` existe desde já pensando na Frente 2: ao
  reagendar, o próprio agendamento sendo editado aparece na busca (mesmo
  `barberId`) e precisa ser ignorado, senão ele sempre "colidiria com
  si mesmo". Na Frente 1 (criação) esse parâmetro nunca é passado.
- A query filtra só por `barberId` + sobreposição de intervalo — não por
  dia (`startAt` dentro do dia), diferente de `findAvailability`, porque
  aqui precisamos do resultado exato, não de uma lista de slots do dia.

**Onde entra em `create()`:** logo depois da validação dos serviços
(`services.length !== data.serviceIds.length`) e antes do loop de geração
de `lookupCode`:

```ts
if (await this.hasOverlap(data.barberId, startAt, endAt)) {
  throw new ConflictException('Esse barbeiro já tem um agendamento nesse horário.');
}
```

(Importar `ConflictException` de `@nestjs/common` — resulta em HTTP 409,
mais correto semanticamente que 400 pra "o recurso que você está tentando
criar conflita com um já existente".)

**Limitação aceita conscientemente (race condition):** a checagem roda
numa transação separada (`withPublicBooking`), antes da transação que
insere o agendamento (`withLookupCode`) — não é atômico. Duas requisições
simultâneas pro mesmo horário, no mesmo milésimo de segundo, ainda podem
colidir (TOCTOU). Resolver isso de verdade exigiria uma constraint de
exclusão no Postgres (`EXCLUDE USING gist` sobre um `tstzrange`), que o
`contract.prisma`/Prisma 8 declarativo não tem como declarar — ficaria pra
uma spec própria se algum dia virar problema real. Mesmo nível de
race condition que as outras checagens de existência já documentadas em
`DEBITOS.md` (`appointment.service.ts` — checagens sem contexto RLS).

### 1.2. Duração consistente com os serviços

Logo após a checagem de conflito, comparar a duração informada com a soma
das durações dos serviços já carregados (`services`, já buscado antes
nessa mesma função):

```ts
const duracaoEsperadaMin = services.reduce((soma, s) => soma + s.durationMinutes, 0);
const duracaoInformadaMin = (endAt.getTime() - startAt.getTime()) / 60000;

if (duracaoInformadaMin !== duracaoEsperadaMin) {
  throw new BadRequestException('A duração informada não corresponde à soma dos serviços escolhidos.');
}
```

### 1.3. Testes (Frente 1)

- `appointment.service.spec.ts`: novos casos pro `create()` — rejeita com
  `ConflictException` quando há sobreposição; aceita quando não há;
  rejeita com `BadRequestException` quando a duração não bate com a soma
  dos serviços.

## Frente 2 — Editar agendamento

## Decisão de design a confirmar

O formulário de edição envia só o que de fato mudou (diff contra o valor
original de cada campo), um PATCH parcial de verdade — diferente do padrão
"reenvia tudo" usado em `ServiceDetailModal`/`UserDetailModal`/
`BarbershopDetailModal`. Motivo: `Appointment` não tem dono exclusivo de
edição (admin e o barbeiro dono podem editar o mesmo registro), então
reenviar campos que não mudaram arrisca sobrescrever, silenciosamente, uma
alteração feita por outra pessoa entre o momento em que o modal foi aberto
e o momento em que foi salvo (lost update) — risco que não existe nos
outros `*DetailModal` hoje porque lá só uma pessoa de cada vez mexe no
registro na prática.

- `startAt`/`endAt` são tratados como um par: só entram no payload (os dois
  juntos) se a data ou a hora exibida mudou em relação ao valor original.
  Quando entram, o modal recalcula `endAt` preservando a duração original
  (`endAt - startAt` em ms, calculada uma vez ao abrir), sem o usuário
  precisar editar a hora de término.
- `clientName`/`clientPhone`/`clientEmail` entram no payload individualmente,
  só os que mudaram.
- Se nada mudou, `salvar()` não faz request nenhuma (fecha o modal direto).

## Backend

### 1. RLS — `api/prisma/contract.prisma`

Adicionar duas novas policies de `UPDATE` em `Appointment`, logo depois das
duas de `DELETE` já existentes (linha ~251), espelhando exatamente o padrão
já usado em `service_update_all`/`service_update_own`:

```
policy_update appointment_update_all {
  target = Appointment
  roles = [public]
  using = sql`app_has_permission('appointments.editall'::text)`
  withCheck = sql`app_has_permission('appointments.editall'::text)`
  @@map("appointment_update_all")
}

policy_update appointment_update_own {
  target = Appointment
  roles = [public]
  using = sql`(app_has_permission('appointments.editown'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))`
  withCheck = sql`(app_has_permission('appointments.editown'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))`
  @@map("appointment_update_own")
}
```

### 2. Migração

- `npx prisma contract emit` pra regerar `contract.json` a partir do
  `contract.prisma` editado.
- `npx prisma migration plan` (sem `--name`, mesma convenção dos pacotes já
  existentes, todos chamados `migration`) — gera um novo pacote em
  `api/migrations/app/<timestamp>_migration/` com as duas `CREATE POLICY`
  acima.
- Nessa mesma migração (que já tem mudança real de contrato, então não cai
  na restrição do `db migrate` contra migração vazia — ver `DEBITOS.md`),
  aproveitar a carona pra atualizar `app_permissions_for_audit` com um passo
  `rawSql` adicional: `CREATE OR REPLACE FUNCTION public.app_permissions_for_audit(...)`
  igual ao conteúdo atual de `api/prisma/manual-functions.sql`, só que com
  a nova linha `WHEN 'Appointment:EDIT' THEN ARRAY['appointments.editall', 'appointments.editown']`
  adicionada. Atualizar `manual-functions.sql` junto.
- Aplicar a migração contra o banco (`npx prisma db migrate` ou comando
  equivalente que o CLI indicar) — usa `DATABASE_URL` do `.env`, sem
  necessidade de ler o arquivo diretamente.

### 3. Catálogo de permissões — `api/src/seed.ts`

- Adicionar ao `PERMISSION_CATALOG`:
  - `{ key: 'appointments.editall', description: 'Editar (reagendar/corrigir dados) agendamentos de qualquer barbearia.' }`
  - `{ key: 'appointments.editown', description: 'Editar (reagendar/corrigir dados) os próprios agendamentos.' }`
- Adicionar `'appointments.editown'` ao array `barberOwnKeys` (perto de
  `'appointments.deleteown'`). ADMIN recebe `editall` automaticamente (loop
  que atribui todo o catálogo, exceto `home.*`, ao profile ADMIN).
- Rodar o seed depois da migração aplicada (`npm run build && npm run
  seed`, ou como o deploy já faz isso hoje), pra os profiles existentes
  ganharem a permissão nova.

### 4. `api/src/appointment/appointment-permission.guard.ts`

Adicionar um branch pro método `PATCH`, no mesmo formato do branch já
existente pro `DELETE` (checando `appointments.editall` /
`appointments.editown`), antes do `if` genérico de leitura.

### 5. `api/src/appointment/appointment.service.ts`

Novo método `update`, aceitando um PATCH parcial de verdade (todos os
campos opcionais, só os que vieram entram no `updateFirst`):

```ts
interface UpdateAppointmentInput {
  startAt?: string;
  endAt?: string;
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
}

async update(id: string, data: UpdateAppointmentInput, permissions: string[], userId: string) {
  const { startAt: startAtInput, endAt: endAtInput, ...rest } = data;

  if ((startAtInput === undefined) !== (endAtInput === undefined)) {
    throw new BadRequestException('startAt e endAt devem ser informados juntos.');
  }

  const datas: { startAt?: Date; endAt?: Date } = {};
  if (startAtInput !== undefined && endAtInput !== undefined) {
    datas.startAt = new Date(startAtInput);
    datas.endAt = new Date(endAtInput);

    if (datas.startAt >= datas.endAt) {
      throw new BadRequestException('startAt deve ser anterior a endAt.');
    }

    // Pra checar conflito precisamos do barberId do agendamento (fixo, essa
    // spec não permite trocar de barbeiro) — leitura dentro do mesmo
    // contexto de permissão/identidade já usado pro update em si.
    const atual = await withAppointmentContext(this.prisma, permissions, userId, (tx) =>
      tx.orm.public.Appointment.where({ id }).select('barberId').first(),
    );
    if (!atual) {
      throw new NotFoundException('Agendamento não encontrado.');
    }

    if (await this.hasOverlap(atual.barberId, datas.startAt, datas.endAt, id)) {
      throw new ConflictException('Esse barbeiro já tem um agendamento nesse horário.');
    }
  }

  const result = await withAppointmentContext(this.prisma, permissions, userId, (tx) =>
    tx.orm.public.Appointment.where({ id }).updateFirst({ ...rest, ...datas }),
  );
  if (!result) {
    throw new NotFoundException('Agendamento não encontrado.');
  }
  return result;
}
```

Mesmo padrão de `hardDelete` já existente nesse arquivo (mesmo
`withAppointmentContext`, mesmo tratamento de "não encontrado" — a RLS
faz o `UPDATE` não afetar nenhuma linha quando falta permissão/ownership,
e isso vira `null`/`NotFoundException`, sem distinguir "não existe" de
"sem permissão", igual já acontece no `hardDelete`). A checagem de
conflito reaproveita o `hasOverlap` da Frente 1, passando o próprio `id`
em `excludeAppointmentId` pra não colidir consigo mesmo.

### 6. `api/src/appointment/appointment.controller.ts`

```ts
interface UpdateAppointmentBody {
  startAt?: string;
  endAt?: string;
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
}

@Patch(':id')
@UseGuards(JwtAuthGuard, AppointmentPermissionGuard)
async update(
  @Param('id') id: string,
  @Body() body: UpdateAppointmentBody,
  @Req() req: RequestWithUser,
) {
  const result = await this.appointmentService.update(id, body, req.user.permissions, req.user.userId);
  await this.auditService.recordAppointment(req.user.userId, 'EDIT', result, req.user.permissions);
  return result;
}
```

(Import `Patch` de `@nestjs/common` junto dos demais.)

## Frontend

### 7. `web/app/components/Input.tsx` — dois componentes novos

Faltam inputs de data e hora no sistema compartilhado de inputs (usado em
todos os outros `*DetailModal`). Adicionar, no mesmo padrão dos já
existentes (`useSomenteLeitura` + `ValorEstatico` quando somente leitura):

- `InputData` — `<input type="date">`, exibição somente-leitura formatada
  como `dd/mm/aaaa`.
- `InputHora` — `<input type="time">`, exibição somente-leitura igual ao
  valor (`HH:mm`, já no formato nativo do `<input type="time">`).

### 8. `web/app/(shell)/barber/AppointmentDetailModal.tsx` (novo arquivo)

Seguindo o padrão já estabelecido dos demais `*DetailModal.tsx`
(`Modal`/`Modal.Cabecalho`/`Modal.Corpo`/`Modal.Rodape`, `empilhar` no
`Modal.Colunas` durante edição):

- Props: `appointment` (precisa incluir `clientEmail`, hoje ausente no
  tipo `Appointment` de `ScheduleView.tsx` — adicionar), `onClose`,
  `onSaved(updated)`.
- Estado local: `date` (string `yyyy-mm-dd`, derivado de `appointment.startAt`),
  `time` (string `HH:mm`, derivado de `appointment.startAt`), `clientName`,
  `clientPhone`, `clientEmail`, `error`, `saving`.
- Abre sempre em modo de edição (`variante="editContent"` fixo — não tem
  modo "visualização" separado aqui, diferente dos outros `*DetailModal`,
  porque o agendamento já tem sua própria visualização — o modal de dia da
  `ScheduleView` — e essa spec não está cobrindo um modal de detalhe
  completo, só o de edição pontual).
- `duracaoMs` guardado uma vez ao montar: `new
  Date(appointment.endAt).getTime() - new
  Date(appointment.startAt).getTime()`.
- `salvar()` monta o payload só com o que mudou (diff contra os valores
  originais de `appointment`, não contra o form inteiro):
  - Se `date` ou `time` mudou em relação ao valor original: calcula
    `novoStartAt = dayjs(`${date} ${time}`).toDate()` e `novoEndAt = new
    Date(novoStartAt.getTime() + duracaoMs)`, inclui os dois
    (`startAt`/`endAt`) no payload, sempre juntos.
  - `clientName`/`clientPhone`/`clientEmail`: cada um entra no payload
    individualmente, só se diferente do valor original.
  - Se o payload resultante for vazio (nada mudou), não faz request — só
    `onClose()`.
  - Se não vazio: `PATCH /api/appointments/${appointment.id}` com o
    payload parcial; em caso de sucesso, chama `onSaved(resultado)` e
    `onClose()`, com toast de sucesso; em caso de erro, mostra mensagem
    (mesmo padrão dos demais).
- Campos: `InputTexto` (Nome), `InputTelefone` (Telefone), `InputEmail`
  (E-mail), `InputData` (Data), `InputHora` (Hora) — em `Modal.Colunas`
  (Data/Hora lado a lado; Nome, Telefone, E-mail cada um em linha cheia
  via `col-span-2`, já que são 3 campos ímpares).

### 9. `web/app/(shell)/barber/ScheduleView.tsx`

- Adicionar `clientEmail: string` ao tipo `Appointment`.
- Nova função `canEdit(permissions)` espelhando `canDelete` (checa
  `appointments.editall`/`appointments.editown`).
- Novo estado `editingAppointment: Appointment | null`.
- Botão de editar (ícone `Pencil`, mesmo estilo botão do `Trash2` já
  existente) ao lado do botão de excluir, tanto na visão em tabela quanto
  no modal de dia — visível só quando `canEdit(me?.permissions)` —
  abrindo `AppointmentDetailModal` com o agendamento clicado.
- Ao salvar com sucesso (`onSaved`), atualizar o `appointments` local:
  `setAppointments((prev) => prev.map((a) => (a.id === updated.id ? {
  ...a, ...updated } : a)))` — sem `router.refresh()`, já que esta tela
  busca os dados via `useEffect`/`apiFetch`, não via server component.

## Testes a ajustar/criar

- `api/src/appointment/appointment-permission.guard.spec.ts` — casos pro
  branch `PATCH` (permite com `editall`, permite com `editown`, rejeita
  sem nenhuma das duas).
- `api/src/appointment/appointment.service.spec.ts` — casos pro `update`
  (seta `app.permissions`/`app.user_id` corretamente, valida
  `startAt >= endAt`, lança `NotFoundException` quando a RLS não afeta
  nenhuma linha, lança `ConflictException` quando `hasOverlap` encontra
  outro agendamento, e confirma que o próprio agendamento sendo editado
  não conta como conflito consigo mesmo via `excludeAppointmentId`).
- `web/app/(shell)/barber/ScheduleView.test.tsx` (se existir — confirmar)
  e um teste novo para `AppointmentDetailModal.tsx`, cobrindo o cálculo de
  duração preservada e o payload enviado ao salvar.

## Fora de escopo (reafirmando a spec)

Trocar barbeiro/serviços do agendamento, edição pelo cliente final sem
login, e notificação ao cliente sobre a mudança.
