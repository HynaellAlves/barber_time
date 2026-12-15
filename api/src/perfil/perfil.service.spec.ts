import { describe, expect, it, vi } from 'vitest';
import { PerfilService } from './perfil.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarServico() {
  const mocks = {
    perfilCreate: vi.fn().mockResolvedValue({}),
  };

  const prisma = {
    perfil: { create: mocks.perfilCreate },
  } as unknown as PrismaService;

  return { servico: new PerfilService(prisma), mocks };
}

describe('PerfilService.create', () => {
  it('normaliza o nome para uppercase com underscore', async () => {
    const { servico, mocks } = criarServico();

    await servico.create({ nome: 'Gerente Regional', descricao: 'Gerencia uma regiao' });

    expect(mocks.perfilCreate).toHaveBeenCalledWith({
      data: { role: 'GERENTE_REGIONAL', descricao: 'Gerencia uma regiao' },
    });
  });

  it('colapsa espacos multiplos e remove espacos nas pontas', async () => {
    const { servico, mocks } = criarServico();

    await servico.create({ nome: '  recepcionista   chefe  ', descricao: 'x' });

    expect(mocks.perfilCreate).toHaveBeenCalledWith({
      data: { role: 'RECEPCIONISTA_CHEFE', descricao: 'x' },
    });
  });
});
