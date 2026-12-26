# Migrar `BarbershopUser` para FK direta em `User`

## Ideia central

Hoje o vínculo entre um barbeiro e a barbearia à qual ele pertence é
modelado via `BarbershopUser`, uma tabela de relação N:N
(`@@unique([barbershopId, userId])`). Na prática, porém, um barbeiro
nunca pertence a mais de uma barbearia por vez — toda a aplicação já
assume isso (campo singular `barbershopId` em `create`/`update` de
usuário, sem nenhuma UI de múltiplos vínculos). A tabela de relação
N:N existe só por causa do modelo de dados, não por uma necessidade de
negócio real.

Esta spec substitui `BarbershopUser` por um campo direto
`barbershopId String?` na própria tabela `User`, alinhando o modelo de
dados à regra de negócio que já existe.

## Objetivo

Remover a tabela `BarbershopUser` do contrato e passar a representar o
vínculo barbeiro ↔ barbearia como uma coluna direta (`barbershopId`)
em `User`, atualizando todos os pontos do sistema que hoje leem ou
escrevem esse vínculo via `BarbershopUser`.

## Necessidade

- **Bug real já identificado:** em `user.service.ts`, método `update()`,
  quando um barbeiro continua com `role === 'BARBER'` mas troca de
  barbearia, o código cria o vínculo novo (`upsert`) mas nunca remove o
  vínculo antigo (o `deleteMany` só roda quando o `role` deixa de ser
  `BARBER`). Isso pode deixar um barbeiro vinculado a duas barbearias ao
  mesmo tempo, por bug, não por design. Uma FK direta (campo único,
  não lista) elimina essa classe de bug por construção — não tem como
  ter dois valores ao mesmo tempo.
- **Simplicidade:** hoje, qualquer policy de RLS que depende desse
  vínculo (ex.: regras `_own` de `Service`, a seleção do próprio
  vínculo do barbeiro) precisa de uma subquery (`EXISTS` sobre
  `BarbershopUser`), em vez de uma comparação direta de coluna. Isso
  adiciona uma tabela, um join e complexidade de RLS sem nenhum ganho
  real, já que o lado N:N nunca é exercitado pela aplicação.
- **Consistência entre modelo de dados e regra de negócio:** o modelo
  atual permite, estruturalmente, algo que a aplicação inteira já
  proíbe por convenção. Alinhar os dois evita que esse descompasso
  gere outros bugs parecidos no futuro.

## Pontos afetados (visão ampla, sem detalhe técnico)

- **Contrato (`contract.prisma`):** remoção do model `BarbershopUser` e
  adição do campo `barbershopId` em `User` (com a FK para
  `Barbershop`).
- **RLS:** todas as policies que hoje usam `BarbershopUser` precisam
  ser reescritas para usar o campo direto — isso inclui, pelo menos, a
  policy `barbershop_user_select_own`, as policies `_own` de `Service`
  criadas na spec de catálogo de serviços, e a RLS de `Appointment`.
- **Backend (`api/src/user/user.service.ts`):** toda a lógica de
  criar/editar barbeiro que hoje gerencia o vínculo via
  `BarbershopUser` (`upsert`/`deleteMany`) passa a ser um update direto
  do campo.
- **Endpoint `/auth/me`:** hoje devolve `barbershopLinks` (lista,
  pensada para N:N); precisa refletir o vínculo único.
- **Dados existentes:** é preciso migrar os vínculos já gravados em
  `BarbershopUser` para o novo campo em `User`, sem perda de dado, como
  parte da migration.
- **Testes:** specs de `user.service.ts` e de qualquer policy de RLS
  afetada precisam ser atualizados para o novo modelo.

Não entra no escopo desta spec: nenhuma mudança de comportamento
visível pro usuário final (a UI já trata isso como vínculo único) —
é puramente uma mudança de modelo de dados e dos pontos que dependem
dele.
