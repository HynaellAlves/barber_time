import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from './prisma.service.js';

const CHAVE_VALIDA = /^[a-z]+\.[a-z]+$/;

/**
 * Abre uma transação e seta `app.permissions` via SET LOCAL, pra que as
 * policies de RLS consigam checar a permissão da sessão atual. SET LOCAL
 * não aceita bind de parâmetro no protocolo do Postgres, então o valor é
 * interpolado direto na string — por isso a filtragem contra CHAVE_VALIDA.
 */
export function withPermissions<T>(
  prisma: PrismaService,
  permissions: string[],
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  const lista = permissions.filter((p) => CHAVE_VALIDA.test(p)).join(',');

  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SET LOCAL app.permissions = '${lista}'`);
    return fn(tx);
  });
}
