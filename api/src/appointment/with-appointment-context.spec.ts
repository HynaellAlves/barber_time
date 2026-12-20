import { describe, expect, it, vi } from 'vitest';
import { withAppointmentContext, withLookupCode } from './with-appointment-context.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarPrismaMock() {
  const executeRawUnsafe = vi.fn().mockResolvedValue(undefined);
  const tx = { $executeRawUnsafe: executeRawUnsafe };
  const prisma = {
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { prisma, executeRawUnsafe };
}

describe('withAppointmentContext', () => {
  it('seta app.permissions e app.user_id juntos antes de rodar a funcao', async () => {
    const { prisma, executeRawUnsafe } = criarPrismaMock();
    const fn = vi.fn().mockResolvedValue('ok');

    const result = await withAppointmentContext(prisma, ['schedule.read'], 'user-1', fn);

    expect(executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'schedule.read'");
    expect(executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.user_id = 'user-1'");
    expect(fn).toHaveBeenCalled();
    expect(result).toBe('ok');
  });

  it('descarta chaves de permissao fora do formato algo.algo', async () => {
    const { prisma, executeRawUnsafe } = criarPrismaMock();

    await withAppointmentContext(prisma, ["'; DROP TABLE x; --", 'schedule.read'], 'user-1', vi.fn());

    expect(executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'schedule.read'");
  });
});

describe('withLookupCode', () => {
  it('seta app.lookup_code antes de rodar a funcao', async () => {
    const { prisma, executeRawUnsafe } = criarPrismaMock();
    const fn = vi.fn().mockResolvedValue('ok');

    const result = await withLookupCode(prisma, 'K9XQ4P', fn);

    expect(executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.lookup_code = 'K9XQ4P'");
    expect(fn).toHaveBeenCalled();
    expect(result).toBe('ok');
  });

  it('rejeita codigo com caracteres invalidos', async () => {
    const { prisma } = criarPrismaMock();

    await expect(withLookupCode(prisma, "'; DROP TABLE x; --", vi.fn())).rejects.toThrow();
  });
});
