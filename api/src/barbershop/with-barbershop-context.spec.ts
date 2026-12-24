import { describe, expect, it, vi } from 'vitest';
import { withBarbershopContext } from './with-barbershop-context.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { criarTxMock, expectSessionVar } from '../test/prisma-mock.js';

function criarPrismaMock() {
  const { tx, query } = criarTxMock();
  const prisma = {
    db: {
      transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
    },
  } as unknown as PrismaService;

  return { prisma, query };
}

describe('withBarbershopContext', () => {
  it('delega pra withPermissions, setando app.permissions antes de rodar a funcao', async () => {
    const { prisma, query } = criarPrismaMock();
    const fn = vi.fn().mockResolvedValue('ok');

    const result = await withBarbershopContext(prisma, ['barbershops.read'], fn);

    expectSessionVar(query, 'app.permissions', 'barbershops.read');
    expect(fn).toHaveBeenCalled();
    expect(result).toBe('ok');
  });
});
