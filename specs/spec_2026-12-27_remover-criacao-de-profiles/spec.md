# Remover criação de profiles pela aplicação

## Ideia central

Profiles de acesso (`Profile`) deixam de poder ser criados pela aplicação (UI e API). A partir de agora, novos profiles só são adicionados via código/seed. A atribuição e a revogação de permissões em profiles já existentes continuam funcionando normalmente.

## Objetivo

Remover a capacidade de criar `Profile`s em runtime, mantendo apenas a listagem de profiles e a atribuição/revogação de permissões sobre eles.

## Necessidade

As checagens literais de `role` espalhadas pelo backend (`appointment.service.ts`, `public-booking.service.ts`, `user.service.ts` — ver `DEBITOS.md`) dependem do valor exato do `role` (`'BARBER'`, `'ADMIN'`) para decidir regras de negócio. Como `Profile.role` é hoje uma string livre e a aplicação permite criar profiles customizados em runtime, um profile novo pensado para atuar como barbeiro (sem se chamar literalmente `BARBER`) escaparia dessas checagens, gerando comportamento incorreto (agendamento rejeitado, barbeiro não listado publicamente, vínculo com barbershop não exigido/permitido corretamente).

Fixando a criação de profiles a mudanças de código revisadas (ao invés de uma ação disponível em runtime para qualquer admin), esse vetor de risco deixa de existir, sem precisar remodelar agora o sistema de permissões para resolver as checagens literais de `role` por completo. Fica registrado em `DEBITOS.md` que essa é uma mitigação de risco, não a resolução completa do débito original.

## Pontos afetados

- API: endpoint de criação de profile (`POST /profiles`), o método de serviço correspondente, e a permissão de catálogo `profiles.create` (será removida do catálogo, já que a ação deixa de existir em qualquer nível).
- Front-end: botão/modal de criação de profile na tela de perfis (`NewProfileModal`).
- Testes (API e front) que cobrem hoje a criação de profile.
- `DEBITOS.md`: atualizar a entrada sobre checagem literal de `role`, registrando essa mitigação.

Fora do escopo: qualquer mudança nas checagens literais de `role` em si, na atribuição/revogação de permissões, ou no modelo de dados de `Profile`.
