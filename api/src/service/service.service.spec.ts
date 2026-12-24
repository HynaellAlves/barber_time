import { describe, expect, it, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { ServiceService } from './service.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarErroFk() {
  return new Prisma.PrismaClientKnownRequestError('Foreign key constraint failed', {
    code: 'P2003',
    clientVersion: 'test',
  });
}

function criarServico() {
  const mocks = {
    serviceCreate: vi.fn().mockResolvedValue({ id: 'svc-1' }),
    serviceFindMany: vi.fn().mockResolvedValue([]),
    serviceUpdate: vi.fn().mockResolvedValue({ id: 'svc-1' }),
    executeRawUnsafe: vi.fn().mockResolvedValue(undefined),
  };

  const tx = {
    service: {
      create: mocks.serviceCreate,
      findMany: mocks.serviceFindMany,
      update: mocks.serviceUpdate,
    },
    $executeRawUnsafe: mocks.executeRawUnsafe,
  };

  const prisma = {
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { servico: new ServiceService(prisma), mocks };
}

describe('ServiceService', () => {
  it('create seta o contexto e cria o serviço', async () => {
    const { servico, mocks } = criarServico();

    await servico.create(
      { barbershopId: 'barb-1', name: 'Corte', durationMinutes: 30, price: 50 },
      ['services.createown'],
      'user-1',
    );

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'services.createown'");
    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.user_id = 'user-1'");
    expect(mocks.serviceCreate).toHaveBeenCalled();
  });

  it('create rejeita quando a barbershop não existe (violação de FK)', async () => {
    const { servico, mocks } = criarServico();
    mocks.serviceCreate.mockRejectedValueOnce(criarErroFk());

    await expect(
      servico.create(
        { barbershopId: 'inexistente', name: 'Corte', durationMinutes: 30, price: 50 },
        ['services.createown'],
        'user-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('findAll seta o contexto com a lista de permissions e o userId recebidos', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll(['services.readown'], 'user-1');

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'services.readown'");
    expect(mocks.serviceFindMany).toHaveBeenCalled();
  });

  it('update seta app.permissions com services.editown', async () => {
    const { servico, mocks } = criarServico();

    await servico.update('svc-1', { name: 'Barba' }, ['services.editown'], 'user-1');

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'services.editown'");
    expect(mocks.serviceUpdate).toHaveBeenCalledWith({ where: { id: 'svc-1' }, data: { name: 'Barba' } });
  });

  it('deactivate seta deactivatedAt', async () => {
    const { servico, mocks } = criarServico();

    await servico.deactivate('svc-1', ['services.editown'], 'user-1');

    expect(mocks.serviceUpdate).toHaveBeenCalledWith({
      where: { id: 'svc-1' },
      data: { deactivatedAt: expect.any(Date) },
    });
  });

  it('reactivate limpa deactivatedAt', async () => {
    const { servico, mocks } = criarServico();

    await servico.reactivate('svc-1', ['services.editown'], 'user-1');

    expect(mocks.serviceUpdate).toHaveBeenCalledWith({
      where: { id: 'svc-1' },
      data: { deactivatedAt: null },
    });
  });
});
