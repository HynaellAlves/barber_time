import { describe, expect, it, vi } from 'vitest';
import { withWorkScheduleContext } from './with-work-schedule-context.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarPrismaMock() {
  const executeRawUnsafe = vi.fn().mockResolvedValue(undefined);
  const tx = { $executeRawUnsafe: executeRawUnsafe };
  const prisma = {
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { prisma, executeRawUnsafe };
}

describe('withWorkScheduleContext', () => {
  it('seta app.permissions e app.user_id antes de rodar a funcao', async () => {
    const { prisma, executeRawUnsafe } = criarPrismaMock();
    const fn = vi.fn().mockResolvedValue('ok');

    const result = await withWorkScheduleContext(prisma, ['schedules.readown'], 'user-1', fn);

    expect(executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'schedules.readown'");
    expect(executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.user_id = 'user-1'");
    expect(fn).toHaveBeenCalled();
    expect(result).toBe('ok');
  });
});
