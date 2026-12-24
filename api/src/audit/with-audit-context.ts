import type { PrismaService } from '../prisma/prisma.service.js';
import type { Tx } from '../prisma/types.js';
import { withPermissions } from '../prisma/with-permissions.js';

/**
 * Ponto de entrada do módulo de auditoria pro contexto de RLS. Hoje só
 * repassa pra withPermissions, mas isola o serviço do módulo genérico.
 */
export function withAuditContext<T>(
  prisma: PrismaService,
  permissions: string[],
  fn: (tx: Tx) => PromiseLike<T>,
): Promise<T> {
  return withPermissions(prisma, permissions, fn);
}
