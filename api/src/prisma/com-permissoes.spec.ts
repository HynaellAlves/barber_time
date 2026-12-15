import { describe, expect, it, vi } from 'vitest';
import { comPermissoes } from './com-permissoes.js';
import type { PrismaService } from './prisma.service.js';

function criarPrismaMock() {
  const executeRawUnsafe = vi.fn().mockResolvedValue(undefined);
  const tx = { $executeRawUnsafe: executeRawUnsafe };
  const prisma = {
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { prisma, executeRawUnsafe };
}

describe('comPermissoes', () => {
  it('seta app.permissoes com as chaves validas antes de rodar a funcao', async () => {
    const { prisma, executeRawUnsafe } = criarPrismaMock();
    const fn = vi.fn().mockResolvedValue('ok');

    const resultado = await comPermissoes(prisma, ['barbearias.ler', 'usuarios.criar'], fn);

    expect(executeRawUnsafe).toHaveBeenCalledWith(
      "SET LOCAL app.permissoes = 'barbearias.ler,usuarios.criar'",
    );
    expect(fn).toHaveBeenCalled();
    expect(resultado).toBe('ok');
  });

  it('descarta chaves fora do formato algo.algo', async () => {
    const { prisma, executeRawUnsafe } = criarPrismaMock();

    await comPermissoes(prisma, ["'; DROP TABLE x; --", 'barbearias.ler', 'sem-ponto'], vi.fn());

    expect(executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissoes = 'barbearias.ler'");
  });

  it('com lista vazia, seta app.permissoes como string vazia', async () => {
    const { prisma, executeRawUnsafe } = criarPrismaMock();

    await comPermissoes(prisma, [], vi.fn());

    expect(executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissoes = ''");
  });
});
