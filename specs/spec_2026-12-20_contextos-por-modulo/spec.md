# Spec — Contextos de RLS por módulo

## Origem

Débito técnico registrado em `specs/spec_2026-12-20_tabela-agendamentos/plan.md` (seção "Dívida técnica registrada (fora desta execução)"), durante a implementação da tabela de agendamentos.

## Objetivo

A função genérica `withPermissions` e o primitivo `setSessionVar` (`api/src/prisma/with-permissions.ts`) continuam existindo exatamente como estão hoje, sem nenhuma mudança de lógica — incluindo a filtragem da lista de permissões (`CHAVE_VALIDA`), que continua genérica e compartilhada.

Cada um dos módulos `audit`, `barbershop` e `user` passa a ter seu próprio arquivo de contexto (ex: `api/src/barbershop/with-barbershop-context.ts`), que chama `withPermissions` por baixo. Os serviços desses módulos passam a chamar essa função própria do módulo em vez de importar `withPermissions` direto de `prisma/`. Isso dá a cada módulo um lugar seu pra acrescentar o que for específico dele no futuro, sem precisar tocar no arquivo compartilhado nem nos outros módulos — mesmo que hoje, pra esses três, não haja nada além do que `withPermissions` já faz.

Durante a Etapa 3 (verificação), foi identificado que `api/src/appointment/with-appointment-context.ts` (já existente, da spec anterior) não segue esse mesmo padrão: `withAppointmentContext` não chama `withPermissions` — em vez disso, duplica a própria lógica de filtragem da lista de permissões (regex `CHAVE_VALIDA` reimplementada ali) e monta a transação do zero com `setSessionVar`. O escopo desta spec foi ampliado para corrigir também esse ponto, fazendo `withAppointmentContext` compor sobre `withPermissions` como os demais módulos.

## Necessidade

Hoje os três módulos importam e chamam `withPermissions` diretamente do `prisma/`, criando um acoplamento direto de cada serviço com a implementação genérica. Isso já foi identificado como ponto a corrigir: cada módulo deveria ter seu próprio ponto de entrada para o contexto de RLS. O módulo de agendamento já tem o seu (`with-appointment-context.ts`), mas com uma duplicação de lógica que também precisa ser corrigida pra ficar consistente com o padrão desta spec.

## Pontos afetados

- `api/src/audit/` (novo arquivo de contexto + troca da chamada direta a `withPermissions` no serviço)
- `api/src/barbershop/` (idem)
- `api/src/user/` (idem)
- `api/src/appointment/with-appointment-context.ts` (`withAppointmentContext` passa a chamar `withPermissions` internamente, em vez de duplicar a filtragem da lista de permissões)
- Testes automatizados desses módulos que hoje mockam/usam `withPermissions` diretamente, ou testam a duplicação em `with-appointment-context.spec.ts`

## Fora de escopo

- Qualquer mudança de comportamento observável nas rotas desses módulos (permissões exigidas, policies de RLS, respostas das rotas). Esta é uma mudança de organização interna do código, não de regra de negócio.
- `withLookupCode` (em `appointment`), que não lida com permissões e já está correto nesse sentido — não é tocado.
