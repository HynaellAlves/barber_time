import type { PrismaService } from '../prisma/prisma.service.js';
import type { Tx } from '../prisma/types.js';
import { setSessionVar } from '../prisma/with-permissions.js';

/**
 * Ponto de entrada do módulo de auth pro contexto de RLS: seta só
 * app.user_id, exigido pela policy barbershop_user_select_own. Não usa
 * withPermissions porque essa policy não depende de nenhuma permissão —
 * qualquer usuário autenticado vê os próprios vínculos.
 */
export function withAuthContext<T>(
  prisma: PrismaService,
  userId: string,
  fn: (tx: Tx) => PromiseLike<T>,
): Promise<T> {
  return prisma.db.transaction(async (tx) => {
    await setSessionVar(tx, 'app.user_id', userId);
    return fn(tx);
  });
}
