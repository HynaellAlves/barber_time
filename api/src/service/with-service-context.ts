import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { setSessionVar, withPermissions } from '../prisma/with-permissions.js';

/**
 * Ponto de entrada do módulo de serviços pro contexto de RLS: abre a
 * transação via withPermissions e seta app.user_id, exigido pelas policies
 * *_own (escopo "só as próprias barbearias" do barbeiro).
 */
export function withServiceContext<T>(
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
