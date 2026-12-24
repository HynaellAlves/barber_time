import type { PrismaService } from '../prisma/prisma.service.js';
import type { Tx } from '../prisma/types.js';
import { setSessionVar } from '../prisma/with-permissions.js';

/**
 * Transação pro fluxo público de agendamento: seta só app.public_booking,
 * sem nenhuma permissão nem identidade de usuário, pra liberar a policy de
 * SELECT de Appointment usada no cálculo de disponibilidade.
 */
export function withPublicBooking<T>(
  prisma: PrismaService,
  fn: (tx: Tx) => PromiseLike<T>,
): Promise<T> {
  return prisma.db.transaction(async (tx) => {
    await setSessionVar(tx, 'app.public_booking', 'true');
    return fn(tx);
  });
}
