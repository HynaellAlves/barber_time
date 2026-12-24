import { describe, expect, it, vi } from 'vitest';
import { ProfileService } from './profile.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarServico() {
  const mocks = {
    perfilCreate: vi.fn().mockResolvedValue({}),
  };

  const prisma = {
    db: { orm: { public: { Profile: { create: mocks.perfilCreate } } } },
  } as unknown as PrismaService;

  return { servico: new ProfileService(prisma), mocks };
}

describe('ProfileService.create', () => {
  it('normaliza o name para uppercase com underscore', async () => {
    const { servico, mocks } = criarServico();

    await servico.create({ name: 'Gerente Regional', description: 'Gerencia uma regiao' });

    expect(mocks.perfilCreate).toHaveBeenCalledWith({
      role: 'GERENTE_REGIONAL',
      description: 'Gerencia uma regiao',
    });
  });

  it('colapsa espacos multiplos e remove espacos nas pontas', async () => {
    const { servico, mocks } = criarServico();

    await servico.create({ name: '  recepcionista   chefe  ', description: 'x' });

    expect(mocks.perfilCreate).toHaveBeenCalledWith({
      role: 'RECEPCIONISTA_CHEFE',
      description: 'x',
    });
  });
});
