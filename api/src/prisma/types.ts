import type { PostgresTransactionContext } from '@prisma/orm-postgres/runtime';
import type { Contract, Models } from '../../prisma/contract.d.ts';

export type { Contract, Models };

/** Contexto de transação do client nativo do Prisma 8, usado por todo helper de RLS. */
export type Tx = PostgresTransactionContext<Contract>;

/** Union dos dias da semana, lida do próprio contrato (substitui o antigo enum gerado). */
export type Weekday = Models.public_WorkSchedule['weekday'];
