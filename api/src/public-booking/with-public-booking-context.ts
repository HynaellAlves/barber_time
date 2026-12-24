import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { setSessionVar } from '../prisma/with-permissions.js';

/**
 * Transação pro fluxo público de agendamento: seta só app.public_booking,
 * sem nenhuma permissão nem identidade de usuário, pra liberar a policy de
 * SELECT de Appointment usada no cálculo de disponibilidade.
 */
export function withPublicBooking<T>(
  prisma: PrismaService,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await setSessionVar(tx, 'app.public_booking', 'true');
    return fn(tx);
  });
}
