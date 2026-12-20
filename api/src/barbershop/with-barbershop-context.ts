import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { withPermissions } from '../prisma/with-permissions.js';

/**
 * Ponto de entrada do módulo de barbershop pro contexto de RLS. Hoje só
 * repassa pra withPermissions, mas isola o serviço do módulo genérico.
 */
export function withBarbershopContext<T>(
  prisma: PrismaService,
  permissions: string[],
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return withPermissions(prisma, permissions, fn);
}
