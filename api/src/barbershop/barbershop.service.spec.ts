import { describe, expect, it, vi } from 'vitest';
import { BarbershopService } from './barbershop.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { criarTxMock, expectSessionVar } from '../test/prisma-mock.js';

function criarServico() {
  const { tx: txBase, query } = criarTxMock();

  const mocks = {
    barbershopCreate: vi.fn().mockResolvedValue({ id: 'barb-1' }),
    barbershopAll: vi.fn().mockResolvedValue([]),
    barbershopWhere: vi.fn(),
    barbershopUpdateFirst: vi.fn().mockResolvedValue({ id: 'barb-1' }),
    barbershopDeleteFirst: vi.fn().mockResolvedValue({ id: 'barb-1' }),
    query,
  };

  mocks.barbershopWhere.mockReturnValue({
    updateFirst: mocks.barbershopUpdateFirst,
    deleteFirst: mocks.barbershopDeleteFirst,
  });

  const orm = {
    public: {
      Barbershop: {
        create: mocks.barbershopCreate,
        all: mocks.barbershopAll,
        where: mocks.barbershopWhere,
      },
    },
  };

  const tx = { ...txBase, orm };

  const prisma = {
    db: {
      transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
    },
  } as unknown as PrismaService;

  return { servico: new BarbershopService(prisma), mocks };
}

describe('BarbershopService', () => {
  it('create seta app.permissions com barbershops.create antes de criar', async () => {
    const { servico, mocks } = criarServico();

    await servico.create({ name: 'Central' }, ['barbershops.create']);

    expectSessionVar(mocks.query, 'app.permissions', 'barbershops.create');
    expect(mocks.barbershopCreate).toHaveBeenCalledWith({ name: 'Central' });
  });

  it('findAll seta o contexto com a lista de permissions recebida', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll(['barbershops.read']);

    expectSessionVar(mocks.query, 'app.permissions', 'barbershops.read');
    expect(mocks.barbershopAll).toHaveBeenCalled();
  });

  it('update seta app.permissions com barbershops.edit', async () => {
    const { servico, mocks } = criarServico();

    await servico.update('barb-1', { name: 'Novo name' }, ['barbershops.edit']);

    expectSessionVar(mocks.query, 'app.permissions', 'barbershops.edit');
    expect(mocks.barbershopWhere).toHaveBeenCalledWith({ id: 'barb-1' });
    expect(mocks.barbershopUpdateFirst).toHaveBeenCalledWith({ name: 'Novo name' });
  });

  it('remove seta app.permissions com barbershops.delete', async () => {
    const { servico, mocks } = criarServico();

    await servico.remove('barb-1', ['barbershops.delete']);

    expectSessionVar(mocks.query, 'app.permissions', 'barbershops.delete');
    expect(mocks.barbershopWhere).toHaveBeenCalledWith({ id: 'barb-1' });
    expect(mocks.barbershopDeleteFirst).toHaveBeenCalled();
  });
});
