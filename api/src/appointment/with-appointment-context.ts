import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { setSessionVar, withPermissions } from '../prisma/with-permissions.js';

/**
 * Transação específica do módulo de agendamento: seta app.permissions (via
 * withPermissions) e app.user_id juntos, sempre, pra que as policies de RLS
 * de Appointment consigam checar tanto a permissão quanto a identidade do
 * usuário logado. Os dois parâmetros são obrigatórios — não tem como chamar
 * essa função esquecendo de passar um dos dois.
 */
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

/**
 * Transação pro fluxo público de consulta por código: seta só app.lookup_code,
 * sem nenhuma permissão nem identidade de usuário.
 */
export function withLookupCode<T>(
  prisma: PrismaService,
  code: string,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await setSessionVar(tx, 'app.lookup_code', code);
    return fn(tx);
  });
}
