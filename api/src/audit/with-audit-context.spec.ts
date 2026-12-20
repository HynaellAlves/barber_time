import { describe, expect, it, vi } from 'vitest';
import { withAuditContext } from './with-audit-context.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarPrismaMock() {
  const executeRawUnsafe = vi.fn().mockResolvedValue(undefined);
  const tx = { $executeRawUnsafe: executeRawUnsafe };
  const prisma = {
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { prisma, executeRawUnsafe };
}

describe('withAuditContext', () => {
  it('delega pra withPermissions, setando app.permissions antes de rodar a funcao', async () => {
    const { prisma, executeRawUnsafe } = criarPrismaMock();
    const fn = vi.fn().mockResolvedValue('ok');

    const result = await withAuditContext(prisma, ['audit.read'], fn);

    expect(executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'audit.read'");
    expect(fn).toHaveBeenCalled();
    expect(result).toBe('ok');
  });
});
