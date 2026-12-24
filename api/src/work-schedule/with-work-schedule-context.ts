import type { PrismaService } from '../prisma/prisma.service.js';
import type { Tx } from '../prisma/types.js';
import { setSessionVar, withPermissions } from '../prisma/with-permissions.js';

export function withWorkScheduleContext<T>(
  prisma: PrismaService,
  permissions: string[],
  userId: string,
  fn: (tx: Tx) => PromiseLike<T>,
): Promise<T> {
  return withPermissions(prisma, permissions, async (tx) => {
    await setSessionVar(tx, 'app.user_id', userId);
    return fn(tx);
  });
}
