# Débitos técnicos

Itens identificados durante o desenvolvimento, fora do escopo da spec em que foram encontrados, a resolver em spec própria no futuro.

## Vulnerabilidade alta em `tar` (dependência transitiva de build do Prisma)

Após o upgrade para Prisma 8 (`specs/spec_2026-12-24_upgrade-prisma-8/`), o `npm audit` em `api/` passou a reportar uma vulnerabilidade de severidade alta em `tar@7.5.24` (DoS por exaustão de memória/CPU, path injection via header PAX, entre outras — ver `github.com/advisories/GHSA-ffhw-4r4q-5cwv` e relacionadas), via `prisma → @prisma/compute-sdk → @vercel/nft → @mapbox/node-pre-gyp → tar`. `npm audit fix`/`--force` não resolvem sem forçar downgrade do próprio `prisma`.

É dependência da ferramenta de build/CLI do Prisma (usada em tempo de desenvolvimento/instalação), não exercitada pelo runtime da aplicação em produção — mesmo padrão de risco teórico-não-explorável do caso anterior (`mysql2`, eliminado por este mesmo upgrade). Reavaliar quando o Prisma publicar uma versão que atualize essa cadeia de dependências.

## `appointment.service.ts` — checagens de existência rodando sem contexto RLS

No método `create` (rota pública de agendamento, sem login), as checagens de `barbershopId`, `barberId`/role e vínculo (`BarbershopUser`) rodam via `this.prisma` direto, sem nenhum contexto de permissão (`withAppointmentContext` ou equivalente). Como `Barbershop`, `User` e `BarbershopUser` têm RLS ativado, essas leituras hoje provavelmente sempre retornam vazio em produção, fazendo a validação de "existe" falhar sempre. Não identificado antes porque os testes mockam o Prisma diretamente.

Diferente dos casos já corrigidos em `service.service.ts`/`user.service.ts` (que viraram checagem via FK constraint do Postgres, já que eram só "esse id existe"), aqui duas das três checagens são regra de negócio, não integridade referencial pura, e não dá pra resolver só com FK:
- `barberId` existe **e** `role === 'BARBER'` — a FK garante só a existência do id, não o valor de `role`.
- vínculo `BarbershopUser` (o barbeiro pertence a essa barbershop) — não existe FK direta de `Appointment` pra `BarbershopUser`, é checagem de relacionamento entre duas tabelas.

Precisa de uma solução própria (ex.: política RLS pública específica, ou função `SECURITY DEFINER`) a desenhar com calma.

## `BarbershopUser` como tabela de relação — provavelmente deveria ser uma FK direta em `User`

Hoje um barbeiro só pode pertencer a uma barbershop por vez, por design (toda a aplicação assume isso: campo singular `barbershopId` em `create`/`update` de usuário, sem UI de múltiplos vínculos). Mas o modelo usa `BarbershopUser`, uma tabela de relação N:N (`@@unique([barbershopId, userId])`), que permitiria múltiplos vínculos por acidente — e dá mais complexidade (RLS com `EXISTS` subquery em vez de comparação direta, mais uma tabela, mais um join) sem ganhar nada, já que a regra de negócio nunca usa o lado N:N de fato.

Trocar por uma coluna direta `barbershopId String?` em `User` simplificaria bastante, mas o raio de impacto é grande: toca `appointment` (RLS de agendamento), `service` (as policies `_own` criadas na spec de catálogo de serviços), `user.service.ts` (toda lógica de criar/editar barbeiro), a policy `barbershop_user_select_own` e a extensão do `/auth/me` com `barbershopLinks` — todas já implementadas sobre o modelo atual. Migrar precisa de uma spec própria, com escopo e impacto avaliados com calma, não no meio de outra spec.

Bug relacionado, achado ao investigar isso: em `user.service.ts`, método `update()`, se um barbeiro continua BARBER mas troca de barbershop, o código só cria o vínculo novo (`upsert`) e nunca remove o vínculo antigo (o `deleteMany` só roda quando o `role` deixa de ser BARBER) — na prática pode deixar o barbeiro vinculado a duas barbershops ao mesmo tempo, por bug, não por design.

## Web — nenhuma página é "instant" (Cache Components / Next 16)

O `next.config.ts` tem `cacheComponents: true` e `partialPrefetching: true` ligados, o que faz o Next 16 validar em dev se a navegação pra cada rota é instantânea. Toda página administrativa do projeto (`admin/users`, `admin/profiles`, `admin/permissions`, `admin/audit`, `services`, `work-schedule`, `AuthGate`) busca dados num server component com `fetch(..., { cache: "no-store" })`, sem `<Suspense>` nem `"use cache"` — então todas bloqueiam a navegação e o dev overlay mostra o Insight "Next.js encountered uncached data during a navigation" nelas.

Não é um bug: é a arquitetura atual (dados dependem da sessão/token de quem está logado, por isso `no-store`). Mas é consistente o suficiente pra valer a pena resolver de um jeito só, em vez de página por página:
- **Mínimo (silencia o aviso, zero mudança de comportamento):** `export const instant = false` em cada página.
- **De verdade (deixa a navegação mais rápida):** adotar `<Suspense>` (streaming) e/ou `"use cache"` nas rotas — mudança arquitetural maior, precisa ser pensada pra aplicação toda, não só numa tela.

Decisão de qual caminho seguir fica pra uma spec própria.

## Web — fundo decorativo (`BACKGROUND_ICONS`) duplicado em três páginas públicas

`/login`, `/consulta` e, agora, `/agendar` repetem o mesmo array de 35+ ícones
posicionados e a mesma estrutura de fundo com gradiente diagonal
(`[background:linear-gradient(135deg,var(--background)_50%,var(--color-surface)_50%)]`),
copiados e colados a cada nova página pública em vez de extraídos para um
componente compartilhado. Com três páginas repetindo a mesma estrutura, já
vale a pena extrair um `PublicPageBackground` reutilizável (fonte, array de
ícones e wrapper) em spec própria, para que a quarta página pública não
repita o mesmo padrão de novo.

## Criação de agendamento (`POST /appointments`) não é auditada — nem autenticada, nem pública

`AppointmentController`/`AppointmentService` nunca chamam `AuditService`, em
nenhum fluxo (nem pelo admin/staff autenticado, nem pela rota pública usada
por `/agendar`). É uma lacuna preexistente, não específica da spec da tela
pública de agendamento.

Dar cobertura ao caso público (cliente anônimo, sem login) não dá pra fazer
reaproveitando `AuditService.save` como está, porque ele foi desenhado em
cima de um usuário autenticado:
- Busca `Credential.findUnique({ userId })` pra achar o e-mail a gravar em
  `userEmail` — não existe `userId`/credencial pra um cliente anônimo.
- A policy de RLS de `INSERT` em `AuditLog` (`audit_log_insert`) exige
  `app_has_permission(perm)` verdadeiro pra alguma permissão mapeada em
  `app_permissions_for_audit(entity, action)` — um cliente anônimo não tem
  nenhuma permissão, então o insert seria sempre bloqueado pela RLS.

Pra viabilizar, precisaria de: uma migration adicionando um branch na
policy de `INSERT` que libere quando
`current_setting('app.public_booking', true) = 'true'` (mesmo padrão já
usado pra leitura pública de `Appointment`); decidir o que gravar em
`userEmail` no lugar do e-mail de credencial (ex.: o `clientEmail` do
próprio agendamento); e mapear `Appointment:CREATE` em
`app_permissions_for_audit` pra essa nova regra. Fica para spec própria,
cobrindo os dois fluxos (autenticado e público) de uma vez.

## Confirmação de agendamento por parte do cliente

Hoje o agendamento é criado direto, sem nenhum passo de confirmação do
lado do cliente. Falta um fluxo de confirmação, com preferência de
enviar 1 dia antes do horário marcado (lembrete + confirmação, não só
lembrete). Envolve decidir canal (e-mail/SMS/WhatsApp), job agendado
pra disparar no momento certo, e o que acontece se o cliente não
confirmar (cancela automaticamente? só fica marcado como pendente?).
Fica para spec própria.

## Visualização de tabela (listagens) pouco estilizada

As tabelas atuais (`Table`/`TableRow`, usadas em serviços, usuários,
barbearias, perfis, auditoria) têm um estilo bem básico. Vale revisar o
visual (espaçamento, hover, zebra striping, responsividade) de forma
consistente entre todas as listagens, em vez de ajustar uma tela de
cada vez.

## Totalizadores do dashboard (`/admin`) pouco trabalhados

Os `StatCard`s do painel inicial (`PainelInicial.tsx`) hoje mostram só
números crus, sem muito refinamento visual ou de conteúdo (ex.:
variação em relação a período anterior, mais contexto). Vale revisar
com calma o que faz sentido mostrar ali e como apresentar melhor.

## Checagem literal de `role` espalhada em guards/portas de entrada

O sistema de permissões é baseado em catálogo (`services.readall`,
`schedules.editown`, etc.), não em `role` direto — mas alguns pontos
ainda comparam `role === 'BARBER'`/`'ADMIN'` literalmente, em vez de
checar a permissão correspondente: `appointment.service.ts` (`create`,
valida que `barberId` é de um usuário com `role === 'BARBER'`),
`user.service.ts` (`create`/`update`, decide se exige `barbershopId`
com base no `role` literal), `seed.ts` (busca o profile `BARBER` pelo
`role`). Precisa de uma revisão com calma pra decidir onde isso é
aceitável (ex.: `seed.ts` é só setup inicial, não request em runtime) e
onde deveria virar checagem de permissão, pra não quebrar se um
profile customizado assumir o papel de barbeiro sem se chamar
literalmente `BARBER`.

## Navegação principal só com ícone, sem rótulo visível

`ShellChrome.tsx`/`NavButton` mostra só o ícone de cada item de
`navItems.ts` (o `label` vira `title`/`aria-label`, não aparece na
tela). Com poucas opções era aceitável, mas conforme a navegação
cresce (hoje já são 8 itens) fica difícil lembrar qual ícone é qual
tela, especialmente pra quem usa o sistema esporadicamente. Vale
pensar numa forma de expor o rótulo (texto ao lado do ícone no
desktop, tooltip mais persistente, ou um modo lista) sem perder o
visual compacto atual. Fica para spec própria, pensando em mobile e
desktop juntos.

## Sem validação estruturada de entrada (Zod)

Hoje a validação de `body`/`params` nos endpoints é manual, espalhada
em `if`s dentro de cada service (ex.: `appointment.service.ts`,
`user.service.ts`), sem um schema declarado. O `AGENTS.md` da `api/` já
aponta que o NestJS instalado aqui suporta `StandardSchemaValidationPipe`
com Zod/Valibot/ArkType direto em `@Body({ schema })`/`@Param('id', {
schema })`, sem precisar de classes/decorators. Vale adotar `zod` (não
instalado em nenhum workspace ainda) pra validação de entrada,
substituindo as checagens manuais por schemas declarativos,
consistentes entre os controllers. Fica para spec própria — decidir
escopo (todos os endpoints de uma vez, ou módulo por módulo) com calma.

## Salvar edição num modal não fecha o modal, só volta pra visualização

Em todos os formulários de edição dentro de `DetailModal`
(`ServiceEditForm`, `UserEditForm`, `BarbershopEditForm`,
`ProfileEditForm`), `onSaved` está ligado a `exitEdit` — ao salvar, o
modal só sai do modo edição e volta pra tela de detalhes do mesmo
registro, em vez de fechar completamente. O esperado é que salvar
feche o modal (mesmo comportamento de `onClose`), não deixe o usuário
precisando fechar manualmente depois. Afeta as 4 telas que usam esse
padrão (`ServicesTable`, `UsersTable`, `BarbershopsTable`,
`ProfilesTable`) — ajustar de um jeito só, via `DetailModal`, em vez de
corrigir tela por tela.

## Horário de trabalho salva dia por dia, sem um botão único

`WorkScheduleView.tsx` (`/work-schedule`) tem um botão de salvar por
linha/dia da semana, exigindo uma ação separada pra cada um dos 7
dias. Vale trocar por um único botão de salvamento que grava todas as
alterações pendentes de uma vez, reduzindo o atrito de configurar o
expediente completo.

## Funções Postgres manuais (`app_has_permission`, `app_permissions_for_audit`) fora do sistema de migração

`contract.prisma` não tem como declarar funções SQL arbitrárias, então
`app_has_permission` e `app_permissions_for_audit` (usadas por várias
policies de RLS) vivem só no banco de produção, criadas manualmente
fora de qualquer migração rastreada — na migração Prisma 7 → 8 a
migração original que criou `app_permissions_for_audit`
(`20261224140541_fix_audit_permission_mapping`) nem existe mais no
repo. Isso já causou um bug real: `app_permissions_for_audit` não tinha
mapeamento pra `Service:DELETE`, então toda exclusão permanente de
serviço falhava silenciosamente ao gravar auditoria (RLS bloqueava o
INSERT, erro engolido pelo try/catch de `audit.service.ts`) — corrigido
nesta sessão, direto no banco. Agora documentado em
`api/prisma/manual-functions.sql`, mas esse arquivo é só histórico/
documentação — não é aplicado automaticamente em nenhum deploy.

Investigado nesta sessão: **não dá pra criar uma migração Prisma 8 só
com passos `rawSql` pra essas funções** — uma migração cujo início e
fim apontam pro mesmo hash de contrato (sem nenhuma mudança real de
schema) precisa de um "passo de dado" (`dataTransform` com
`invariantId`) pra não ser recusada; sem isso, `db migrate` recusa a
migração e continuaria recusando em todo deploy futuro até ela ser
apagada (confirmado na doc oficial do Prisma 8,
`references/supabase.md`: *"Do not write a migration with only these
steps: `db migrate` refuses it"*). O caminho correto, segundo a
própria doc, é dobrar os passos `rawSql` dessas funções dentro da
**próxima migração que já muda o contrato de verdade** (carona numa
mudança real) — feito na spec `hard-delete-agendamentos`, que já
precisava de uma policy nova em `Appointment`. Se uma spec futura
precisar alterar essas funções de novo e não houver nenhuma mudança de
contrato simultânea pra pegar carona, repetir o processo desta sessão:
aplicar direto no banco + atualizar `manual-functions.sql`.

## Modal (`DetailModal`) pouco estilizado

Já ganhou ícone por campo (`Field.icon`) e no título (`titleIcon`), e os
campos de status/cargo/ação viraram `Badge`. Ainda falta revisar o
estilo geral do container (espaçamento, tipografia, um header mais
trabalhado), de forma consistente com o resto do design system.

## `Barbershop` sem campos de endereço

Hoje `model Barbershop` só tem `id`, `name`, `createdAt`, `updatedAt` —
sem endereço completo, cidade, estado nem CEP. Adicionar esses campos
(todos opcionais/`String?`, já que barbearias existentes não têm esse
dado preenchido) ao contrato, com a migração e os ajustes de
formulário/exibição (`NewBarbershopModal`, `BarbershopActions`,
`BarbershopsTable`) correspondentes. Fica para spec própria.

## Convenção de posicionamento de botões de ação (rodapé) não auditada no resto do app

Ao migrar o `DetailModal` genérico para modais próprios por tela
(`specs/spec_2026-12-26_modal-detalhe-componentizado/`), foi corrigido um
caso em que os botões de ação (Cancelar/Salvar) ficavam embutidos dentro
do corpo do modal (`EditPermissionsFields`), em vez de em `Modal.Rodape`
como os demais. Esse achado foi pontual — só os 6 modais de detalhe
tocados nessa spec foram revisados quanto a essa convenção.

Esse débito é de natureza diferente dos outros já registrados aqui: não
é uma lacuna de feature, nem um problema de segurança/integridade, é uma
questão de **consistência de convenção de estrutura de componente** —
mais difícil de avaliar objetivamente (depende de decidir, com calma, se
vale a pena formalizar essa regra e auditar todo o app atrás dela, ou se
é baixo risco o suficiente para corrigir caso a caso quando notado).

Vale uma auditoria futura nos outros modais/formulários do app (modais
de criação — `NewServiceModal`, `NewUserModal`, `NewBarbershopModal`,
`NewProfileModal` —, que não usam o compound `Modal.tsx` e têm seus
próprios botões de ação soltos no fim do formulário, fora de qualquer
`Modal.Rodape`) para confirmar se seguem a mesma convenção ou se têm o
mesmo tipo de inconsistência, decidindo então se vale formalizar e
migrá-los também para o padrão `Modal`/`Modal.Rodape`.

## `Modal.Colunas` não empilha em 1 coluna no modo de edição do Serviço

`Modal.Colunas` (`web/app/components/Modal.tsx`) recebeu uma prop
`empilhar?: boolean` pra forçar `grid-cols-1` (em vez de `grid-cols-2`)
quando o modal está em edição, evitando que inputs editáveis (select,
input numérico) fiquem apertados lado a lado. Implementada com um
ternário retornando duas classNames completas e literais (não
template string com variável interpolada, que é o jeito errado de
fazer isso no Tailwind e foi descartado antes desta tentativa) —
`ServiceDetailModal.tsx` já passa `empilhar={editing}`.

Mesmo assim, confirmado por print do usuário que o modal de Serviço em
modo de edição continua renderizando 2 colunas (Nome ao lado de
Duração) em vez de empilhar. Revisão do código (`Modal.tsx` e
`ServiceDetailModal.tsx`) não encontrou nada de errado na lógica React
nem na className; suspeita é de cache do navegador/dev server (pedido
hard refresh e restart do `next dev`, ainda não confirmado se resolve),
mas pode ser algo mais sutil no Tailwind v4/Turbopack não coberto por
essa hipótese. Sem acesso a navegador neste ambiente para depurar
visualmente — precisa de investigação com o usuário observando o
DOM/CSS real (DevTools) na próxima sessão.

## Checagem de conflito de horário em `Appointment` não é atômica (race condition aceita)

Na spec `specs/spec_2026-12-26_editar-agendamento/` (Frente 1), a
checagem de sobreposição de horário entre agendamentos do mesmo
barbeiro (`AppointmentService.hasOverlap`, usada em `create()` e depois
em `update()`) roda como uma leitura separada, antes da transação que
grava o agendamento — não é atômica com o insert/update. Duas
requisições simultâneas pro mesmo barbeiro/horário, coincidindo no
mesmo intervalo mínimo de tempo, podem as duas passar pela checagem
antes de qualquer uma gravar, resultando em dois agendamentos
sobrepostos.

Decisão explícita do dono do projeto: aceitar esse risco por ora (janela
muito pequena), em vez de fechar com uma exclusion constraint do
Postgres (`EXCLUDE USING gist` sobre `barberId` + `tstzrange(startAt,
endAt)`, com a extensão `btree_gist`) — que garantiria no nível do banco,
mas exigiria um passo `rawSql` manual na migração, já que o
`contract.prisma` declarativo não tem como expressar exclusion
constraints. Mesmo nível de risco já aceito nas outras checagens de
existência sem contexto RLS documentadas acima
(`appointment.service.ts`). Reavaliar se algum dia virar problema real
em produção.
