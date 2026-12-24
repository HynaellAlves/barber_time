import { describe, expect, it, vi } from 'vitest';
import { withAppointmentContext, withLookupCode } from './with-appointment-context.js';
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

describe('withAppointmentContext', () => {
  it('seta app.permissions e app.user_id juntos antes de rodar a funcao', async () => {
    const { prisma, query } = criarPrismaMock();
    const fn = vi.fn().mockResolvedValue('ok');

    const result = await withAppointmentContext(prisma, ['schedule.read'], 'user-1', fn);

    expectSessionVar(query, 'app.permissions', 'schedule.read');
    expectSessionVar(query, 'app.user_id', 'user-1');
    expect(fn).toHaveBeenCalled();
    expect(result).toBe('ok');
  });

  it('descarta chaves de permissao fora do formato algo.algo', async () => {
    const { prisma, query } = criarPrismaMock();

    await withAppointmentContext(prisma, ["'; DROP TABLE x; --", 'schedule.read'], 'user-1', vi.fn());

    expectSessionVar(query, 'app.permissions', 'schedule.read');
  });
});

describe('withLookupCode', () => {
  it('seta app.lookup_code antes de rodar a funcao', async () => {
    const { prisma, query } = criarPrismaMock();
    const fn = vi.fn().mockResolvedValue('ok');

    const result = await withLookupCode(prisma, 'K9XQ4P', fn);

    expectSessionVar(query, 'app.lookup_code', 'K9XQ4P');
    expect(fn).toHaveBeenCalled();
    expect(result).toBe('ok');
  });

  it('passa o codigo como parametro vinculado, sem interpolar na SQL', async () => {
    const { prisma, query } = criarPrismaMock();

    await withLookupCode(prisma, "'; DROP TABLE x; --", vi.fn());

    expectSessionVar(query, 'app.lookup_code', "'; DROP TABLE x; --");
  });
});
