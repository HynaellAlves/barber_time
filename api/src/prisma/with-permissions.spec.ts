import { describe, expect, it, vi } from 'vitest';
import { withPermissions } from './with-permissions.js';
import type { PrismaService } from './prisma.service.js';

function criarPrismaMock() {
  const executeRawUnsafe = vi.fn().mockResolvedValue(undefined);
  const tx = { $executeRawUnsafe: executeRawUnsafe };
  const prisma = {
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { prisma, executeRawUnsafe };
}

describe('withPermissions', () => {
  it('seta app.permissions com as chaves validas antes de rodar a funcao', async () => {
    const { prisma, executeRawUnsafe } = criarPrismaMock();
    const fn = vi.fn().mockResolvedValue('ok');

    const result = await withPermissions(prisma, ['barbershops.read', 'users.create'], fn);

    expect(executeRawUnsafe).toHaveBeenCalledWith(
      "SET LOCAL app.permissions = 'barbershops.read,users.create'",
    );
    expect(fn).toHaveBeenCalled();
    expect(result).toBe('ok');
  });

  it('descarta chaves fora do formato algo.algo', async () => {
    const { prisma, executeRawUnsafe } = criarPrismaMock();

    await withPermissions(prisma, ["'; DROP TABLE x; --", 'barbershops.read', 'sem-ponto'], vi.fn());

    expect(executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'barbershops.read'");
  });

  it('com lista vazia, seta app.permissions como string vazia', async () => {
    const { prisma, executeRawUnsafe } = criarPrismaMock();

    await withPermissions(prisma, [], vi.fn());

    expect(executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = ''");
  });
});
