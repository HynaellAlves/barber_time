import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { BigNumber } from 'bignumber.js';
import { ServiceService } from './service.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { criarTxMock, expectSessionVar } from '../test/prisma-mock.js';

function criarErroFk() {
  return { sqlState: '23503' };
}

function criarServico() {
  const { tx: txBase, query } = criarTxMock();

  const mocks = {
    serviceCreate: vi.fn().mockResolvedValue({ id: 'svc-1' }),
    serviceOrderBy: vi.fn(),
    serviceAll: vi.fn().mockResolvedValue([]),
    serviceWhere: vi.fn(),
    serviceUpdateFirst: vi.fn().mockResolvedValue({ id: 'svc-1' }),
    serviceDeleteFirst: vi.fn().mockResolvedValue({ id: 'svc-1' }),
    query,
  };

  mocks.serviceOrderBy.mockReturnValue({ all: mocks.serviceAll });
  mocks.serviceWhere.mockReturnValue({
    updateFirst: mocks.serviceUpdateFirst,
    deleteFirst: mocks.serviceDeleteFirst,
  });

  const orm = {
    public: {
      Service: {
        create: mocks.serviceCreate,
        orderBy: mocks.serviceOrderBy,
        where: mocks.serviceWhere,
      },
    },
  };

  const tx = { ...txBase, orm };

  const prisma = {
    db: {
      transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
    },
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

    expectSessionVar(mocks.query, 'app.permissions', 'services.createown');
    expectSessionVar(mocks.query, 'app.user_id', 'user-1');
    expect(mocks.serviceCreate).toHaveBeenCalledWith({
      barbershopId: 'barb-1',
      name: 'Corte',
      durationMinutes: 30,
      price: expect.any(BigNumber),
    });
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

    expectSessionVar(mocks.query, 'app.permissions', 'services.readown');
    expect(mocks.serviceOrderBy).toHaveBeenCalled();
  });

  it('update seta app.permissions com services.editown', async () => {
    const { servico, mocks } = criarServico();

    await servico.update('svc-1', { name: 'Barba' }, ['services.editown'], 'user-1');

    expectSessionVar(mocks.query, 'app.permissions', 'services.editown');
    expect(mocks.serviceWhere).toHaveBeenCalledWith({ id: 'svc-1' });
    expect(mocks.serviceUpdateFirst).toHaveBeenCalledWith({ name: 'Barba' });
  });

  it('update rejeita quando o serviço não existe', async () => {
    const { servico, mocks } = criarServico();
    mocks.serviceUpdateFirst.mockResolvedValueOnce(null);

    await expect(
      servico.update('svc-inexistente', { name: 'Barba' }, ['services.editown'], 'user-1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('deactivate seta deactivatedAt', async () => {
    const { servico, mocks } = criarServico();

    await servico.deactivate('svc-1', ['services.editown'], 'user-1');

    expect(mocks.serviceUpdateFirst).toHaveBeenCalledWith({ deactivatedAt: expect.any(Date) });
  });

  it('reactivate limpa deactivatedAt', async () => {
    const { servico, mocks } = criarServico();

    await servico.reactivate('svc-1', ['services.editown'], 'user-1');

    expect(mocks.serviceUpdateFirst).toHaveBeenCalledWith({ deactivatedAt: null });
  });

  describe('hardDelete', () => {
    it('seta o contexto e exclui o serviço', async () => {
      const { servico, mocks } = criarServico();

      await servico.hardDelete('svc-1', ['services.deleteown'], 'user-1');

      expectSessionVar(mocks.query, 'app.permissions', 'services.deleteown');
      expectSessionVar(mocks.query, 'app.user_id', 'user-1');
      expect(mocks.serviceWhere).toHaveBeenCalledWith({ id: 'svc-1' });
      expect(mocks.serviceDeleteFirst).toHaveBeenCalled();
    });

    it('rejeita quando o serviço não existe', async () => {
      const { servico, mocks } = criarServico();
      mocks.serviceDeleteFirst.mockResolvedValueOnce(null);

      await expect(
        servico.hardDelete('svc-inexistente', ['services.deleteown'], 'user-1'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
