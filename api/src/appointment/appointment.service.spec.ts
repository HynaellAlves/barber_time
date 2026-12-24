import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppointmentService } from './appointment.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarServico() {
  const mocks = {
    barbershopFindUnique: vi.fn().mockResolvedValue({ id: 'barb-1' }),
    userFindUnique: vi.fn().mockResolvedValue({ id: 'barber-1', role: 'BARBER' }),
    barbershopUserFindUnique: vi.fn().mockResolvedValue({ id: 'link-1' }),
    serviceFindMany: vi.fn().mockResolvedValue([
      { id: 'servico-1', price: 30 },
      { id: 'servico-2', price: 50 },
    ]),
    appointmentCreate: vi.fn().mockResolvedValue({ id: 'appt-1', lookupCode: 'ABCDEF' }),
    appointmentServiceCreateMany: vi.fn().mockResolvedValue({ count: 2 }),
    appointmentFindFirst: vi.fn().mockResolvedValue({ id: 'appt-1' }),
    appointmentFindMany: vi.fn().mockResolvedValue([]),
    executeRawUnsafe: vi.fn().mockResolvedValue(undefined),
  };

  const tx = {
    appointment: {
      create: mocks.appointmentCreate,
      findFirst: mocks.appointmentFindFirst,
      findMany: mocks.appointmentFindMany,
    },
    appointmentService: { createMany: mocks.appointmentServiceCreateMany },
    $executeRawUnsafe: mocks.executeRawUnsafe,
  };

  const prisma = {
    barbershop: { findUnique: mocks.barbershopFindUnique },
    user: { findUnique: mocks.userFindUnique },
    barbershopUser: { findUnique: mocks.barbershopUserFindUnique },
    service: { findMany: mocks.serviceFindMany },
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { servico: new AppointmentService(prisma), mocks };
}

const DADOS_VALIDOS = {
  barbershopId: 'barb-1',
  barberId: 'barber-1',
  startAt: '2026-12-21T10:00:00.000Z',
  endAt: '2026-12-21T10:30:00.000Z',
  clientName: 'Cliente Teste',
  clientPhone: '11999999999',
  clientEmail: 'cliente@teste.com',
  serviceIds: ['servico-1', 'servico-2'],
};

describe('AppointmentService.create', () => {
  beforeEach(() => vi.clearAllMocks());

  it('cria o agendamento quando tudo e valido', async () => {
    const { servico, mocks } = criarServico();

    const result = await servico.create(DADOS_VALIDOS);

    expect(mocks.appointmentCreate).toHaveBeenCalled();
    expect(result).toEqual({ id: 'appt-1', lookupCode: 'ABCDEF' });
  });

  it('seta app.lookup_code com o mesmo codigo usado no insert', async () => {
    const { servico, mocks } = criarServico();

    await servico.create(DADOS_VALIDOS);

    const chamadaSet = mocks.executeRawUnsafe.mock.calls[0][0] as string;
    expect(chamadaSet).toMatch(/^SET LOCAL app\.lookup_code = '.+'$/);

    const codigoUsado = chamadaSet.match(/'(.+)'/)?.[1];
    const dadosInsert = mocks.appointmentCreate.mock.calls[0][0].data;
    expect(dadosInsert.lookupCode).toBe(codigoUsado);
  });

  it('cria as linhas de AppointmentService com o preco atual de cada servico', async () => {
    const { servico, mocks } = criarServico();

    await servico.create(DADOS_VALIDOS);

    expect(mocks.appointmentServiceCreateMany).toHaveBeenCalledWith({
      data: [
        { appointmentId: 'appt-1', serviceId: 'servico-1', price: 30 },
        { appointmentId: 'appt-1', serviceId: 'servico-2', price: 50 },
      ],
    });
  });

  it('rejeita quando startAt nao e anterior a endAt', async () => {
    const { servico } = criarServico();

    await expect(
      servico.create({ ...DADOS_VALIDOS, startAt: '2026-12-21T11:00:00.000Z', endAt: '2026-12-21T10:00:00.000Z' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejeita quando serviceIds esta vazio', async () => {
    const { servico } = criarServico();

    await expect(servico.create({ ...DADOS_VALIDOS, serviceIds: [] })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejeita quando um dos serviceIds e invalido para a barbershop', async () => {
    const { servico, mocks } = criarServico();
    mocks.serviceFindMany.mockResolvedValueOnce([{ id: 'servico-1', price: 30 }]);

    await expect(servico.create(DADOS_VALIDOS)).rejects.toThrow(BadRequestException);
  });

  it('rejeita quando a barbershop nao existe', async () => {
    const { servico, mocks } = criarServico();
    mocks.barbershopFindUnique.mockResolvedValueOnce(null);

    await expect(servico.create(DADOS_VALIDOS)).rejects.toThrow(BadRequestException);
  });

  it('rejeita quando o barberId nao e um BARBER', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValueOnce({ id: 'barber-1', role: 'ADMIN' });

    await expect(servico.create(DADOS_VALIDOS)).rejects.toThrow(BadRequestException);
  });

  it('rejeita quando o barbeiro nao pertence a barbershop informada', async () => {
    const { servico, mocks } = criarServico();
    mocks.barbershopUserFindUnique.mockResolvedValueOnce(null);

    await expect(servico.create(DADOS_VALIDOS)).rejects.toThrow(BadRequestException);
  });
});

describe('AppointmentService.findByLookupCode', () => {
  beforeEach(() => vi.clearAllMocks());

  it('seta app.lookup_code e busca o agendamento', async () => {
    const { servico, mocks } = criarServico();

    await servico.findByLookupCode('ABCDEF');

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.lookup_code = 'ABCDEF'");
    expect(mocks.appointmentFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { lookupCode: 'ABCDEF' } }),
    );
  });

  it('nao seleciona dados do cliente no retorno', async () => {
    const { servico, mocks } = criarServico();

    await servico.findByLookupCode('ABCDEF');

    const chamada = mocks.appointmentFindFirst.mock.calls[0][0];
    expect(chamada.select).not.toHaveProperty('clientName');
    expect(chamada.select).not.toHaveProperty('clientPhone');
    expect(chamada.select).not.toHaveProperty('clientEmail');
  });

  it('seleciona os servicos do agendamento com preco e nome', async () => {
    const { servico, mocks } = criarServico();

    await servico.findByLookupCode('ABCDEF');

    const chamada = mocks.appointmentFindFirst.mock.calls[0][0];
    expect(chamada.select.services).toEqual({
      select: { price: true, service: { select: { name: true } } },
    });
  });
});

describe('AppointmentService.findAll', () => {
  beforeEach(() => vi.clearAllMocks());

  it('seta app.permissions e app.user_id antes de listar', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll(['schedule.read'], 'user-1');

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'schedule.read'");
    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.user_id = 'user-1'");
    expect(mocks.appointmentFindMany).toHaveBeenCalled();
  });
});
