import { describe, expect, it, vi } from 'vitest';
import { BarbershopService } from './barbershop.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarServico() {
  const mocks = {
    barbershopCreate: vi.fn().mockResolvedValue({ id: 'barb-1' }),
    barbershopFindMany: vi.fn().mockResolvedValue([]),
    barbershopUpdate: vi.fn().mockResolvedValue({ id: 'barb-1' }),
    barbershopDelete: vi.fn().mockResolvedValue({ id: 'barb-1' }),
    executeRawUnsafe: vi.fn().mockResolvedValue(undefined),
  };

  const tx = {
    barbershop: {
      create: mocks.barbershopCreate,
      findMany: mocks.barbershopFindMany,
      update: mocks.barbershopUpdate,
      delete: mocks.barbershopDelete,
    },
    $executeRawUnsafe: mocks.executeRawUnsafe,
  };

  const prisma = {
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { servico: new BarbershopService(prisma), mocks };
}

describe('BarbershopService', () => {
  it('create seta app.permissions com barbershops.create antes de criar', async () => {
    const { servico, mocks } = criarServico();

    await servico.create({ name: 'Central' }, ['barbershops.create']);

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'barbershops.create'");
    expect(mocks.barbershopCreate).toHaveBeenCalledWith({ data: { name: 'Central' } });
  });

  it('findAll seta o contexto com a lista de permissions recebida', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll(['barbershops.read']);

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'barbershops.read'");
    expect(mocks.barbershopFindMany).toHaveBeenCalled();
  });

  it('update seta app.permissions com barbershops.edit', async () => {
    const { servico, mocks } = criarServico();

    await servico.update('barb-1', { name: 'Novo name' }, ['barbershops.edit']);

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'barbershops.edit'");
    expect(mocks.barbershopUpdate).toHaveBeenCalledWith({
      where: { id: 'barb-1' },
      data: { name: 'Novo name' },
    });
  });

  it('remove seta app.permissions com barbershops.delete', async () => {
    const { servico, mocks } = criarServico();

    await servico.remove('barb-1', ['barbershops.delete']);

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'barbershops.delete'");
    expect(mocks.barbershopDelete).toHaveBeenCalledWith({ where: { id: 'barb-1' } });
  });
});
