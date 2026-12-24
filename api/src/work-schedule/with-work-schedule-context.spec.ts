import { describe, expect, it, vi } from 'vitest';
import { withWorkScheduleContext } from './with-work-schedule-context.js';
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

describe('withWorkScheduleContext', () => {
  it('seta app.permissions e app.user_id antes de rodar a funcao', async () => {
    const { prisma, query } = criarPrismaMock();
    const fn = vi.fn().mockResolvedValue('ok');

    const result = await withWorkScheduleContext(prisma, ['schedules.readown'], 'user-1', fn);

    expectSessionVar(query, 'app.permissions', 'schedules.readown');
    expectSessionVar(query, 'app.user_id', 'user-1');
    expect(fn).toHaveBeenCalled();
    expect(result).toBe('ok');
  });
});
