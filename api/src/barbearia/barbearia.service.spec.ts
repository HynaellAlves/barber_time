import { describe, expect, it, vi } from 'vitest';
import { BarbeariaService } from './barbearia.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarServico() {
  const mocks = {
    barbeariaCreate: vi.fn().mockResolvedValue({ id: 'barb-1' }),
    barbeariaFindMany: vi.fn().mockResolvedValue([]),
    barbeariaUpdate: vi.fn().mockResolvedValue({ id: 'barb-1' }),
    barbeariaDelete: vi.fn().mockResolvedValue({ id: 'barb-1' }),
    executeRawUnsafe: vi.fn().mockResolvedValue(undefined),
  };

  const tx = {
    barbearia: {
      create: mocks.barbeariaCreate,
      findMany: mocks.barbeariaFindMany,
      update: mocks.barbeariaUpdate,
      delete: mocks.barbeariaDelete,
    },
    $executeRawUnsafe: mocks.executeRawUnsafe,
  };

  const prisma = {
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { servico: new BarbeariaService(prisma), mocks };
}

describe('BarbeariaService', () => {
  it('create seta app.permissoes com barbearias.criar antes de criar', async () => {
    const { servico, mocks } = criarServico();

    await servico.create({ nome: 'Central' }, ['barbearias.criar']);

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissoes = 'barbearias.criar'");
    expect(mocks.barbeariaCreate).toHaveBeenCalledWith({ data: { nome: 'Central' } });
  });

  it('findAll seta o contexto com a lista de permissoes recebida', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll(['barbearias.ler']);

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissoes = 'barbearias.ler'");
    expect(mocks.barbeariaFindMany).toHaveBeenCalled();
  });

  it('update seta app.permissoes com barbearias.editar', async () => {
    const { servico, mocks } = criarServico();

    await servico.update('barb-1', { nome: 'Novo nome' }, ['barbearias.editar']);

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissoes = 'barbearias.editar'");
    expect(mocks.barbeariaUpdate).toHaveBeenCalledWith({
      where: { id: 'barb-1' },
      data: { nome: 'Novo nome' },
    });
  });

  it('remove seta app.permissoes com barbearias.excluir', async () => {
    const { servico, mocks } = criarServico();

    await servico.remove('barb-1', ['barbearias.excluir']);

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissoes = 'barbearias.excluir'");
    expect(mocks.barbeariaDelete).toHaveBeenCalledWith({ where: { id: 'barb-1' } });
  });
});
