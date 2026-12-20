# Plano — Contextos de RLS por módulo

## O que não muda

- `api/src/prisma/with-permissions.ts`: zero alteração. `setSessionVar`, `withPermissions` e a regex `CHAVE_VALIDA` continuam exatamente como estão, como o ponto genérico e compartilhado que já são hoje.
- Nenhuma policy de RLS, nenhuma permissão exigida por rota, nenhum teste existente de guard.
- `withLookupCode` (em `appointment`), que não lida com permissões.

## Novo arquivo por módulo

Cada um dos três módulos ganha um arquivo de contexto próprio, no mesmo estilo de `api/src/appointment/with-appointment-context.ts`: importa `withPermissions` de `../prisma/with-permissions.js` e expõe uma função com o mesmo formato `(prisma, permissions, fn) => Promise<T>`, só repassando pra `withPermissions` por baixo. Nenhuma lógica nova — é um wrapper nomeado por módulo, pronto para receber lógica específica no futuro sem mexer no genérico.

### `api/src/audit/with-audit-context.ts`

```ts
import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { withPermissions } from '../prisma/with-permissions.js';

export function withAuditContext<T>(
  prisma: PrismaService,
  permissions: string[],
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return withPermissions(prisma, permissions, fn);
}
```

### `api/src/barbershop/with-barbershop-context.ts`

Mesma assinatura, função `withBarbershopContext`.

### `api/src/user/with-user-context.ts`

Mesma assinatura, função `withUserContext`.

## Correção em `appointment`

`api/src/appointment/with-appointment-context.ts` passa a compor sobre `withPermissions` em vez de duplicar a filtragem da lista de permissões. Remove a regex `CHAVE_VALIDA` local e o `prisma.$transaction` manual de `withAppointmentContext`, delegando a abertura da transação e o `SET LOCAL app.permissions` pra `withPermissions`, e setando só o que é específico do agendamento (`app.user_id`) dentro do callback:

```ts
import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { setSessionVar, withPermissions } from '../prisma/with-permissions.js';

export function withAppointmentContext<T>(
  prisma: PrismaService,
  permissions: string[],
  userId: string,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return withPermissions(prisma, permissions, async (tx) => {
    await setSessionVar(tx, 'app.user_id', userId);
    return fn(tx);
  });
}
```

`withLookupCode`, logo abaixo no mesmo arquivo, não muda — continua montando a própria transação com `setSessionVar(tx, 'app.lookup_code', code)`, já que não lida com permissões.

O comportamento observável é idêntico ao atual: as mesmas duas chamadas a `SET LOCAL` (`app.permissions` depois `app.user_id`), na mesma ordem, dentro da mesma transação — só muda quem monta a transação e filtra a lista.

## Alterações nos serviços

Em cada serviço, trocar o import e as chamadas:

- `api/src/audit/audit.service.ts`: troca `import { withPermissions } from '../prisma/with-permissions.js'` por `import { withAuditContext } from './with-audit-context.js'`; as duas chamadas (`save` e `findAll`) passam a usar `withAuditContext(this.prisma, permissions, ...)`.
- `api/src/barbershop/barbershop.service.ts`: troca o import por `import { withBarbershopContext } from './with-barbershop-context.js'`; as quatro chamadas (`create`, `findAll`, `update`, `remove`) passam a usar `withBarbershopContext(...)`.
- `api/src/user/user.service.ts`: troca o import por `import { withUserContext } from './with-user-context.js'`; as duas chamadas (`create` e `update`) passam a usar `withUserContext(...)`.

Nenhuma outra linha desses arquivos muda — os métodos que não usam `withPermissions` hoje (`findAll`, `deactivate`, `reactivate` de `UserService`) continuam exatamente como estão.

## Testes

Nenhum teste existente (`audit.service.spec.ts`, `barbershop.service.spec.ts`, `user.service.spec.ts`) referencia `withPermissions` diretamente — eles mockam `PrismaService`/`$transaction`, então devem continuar passando sem alteração, já que o comportamento de `withBarbershopContext`/`withUserContext`/`withAuditContext` é idêntico ao de `withPermissions` (mesma assinatura, mesmo corpo por repasse).

`with-appointment-context.spec.ts` também não deve precisar de ajuste: os dois testes de `withAppointmentContext` já verificam o `SET LOCAL` final (via mock de `$transaction`/`$executeRawUnsafe`), que continua idêntico após a mudança — a refatoração só move quem chama `$transaction` e filtra a lista, sem mudar o que é de fato executado no banco.

Novos arquivos de teste, um por módulo (`audit`, `barbershop`, `user`), espelhando `with-appointment-context.spec.ts` só no essencial: confirmar que a função própria do módulo delega pra `withPermissions` corretamente (chama com os mesmos argumentos e retorna o mesmo resultado). Não precisa testar de novo a lógica interna de `setSessionVar`/`CHAVE_VALIDA`, que já tem cobertura no teste do arquivo genérico.

## Etapa 5 (varredura)

Mesma sequência já usada nas specs anteriores: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm audit --omit=dev`. Nenhuma migration, nenhum dado em banco, nenhuma mudança de comportamento de rota — é refactor puro de organização de arquivos.
