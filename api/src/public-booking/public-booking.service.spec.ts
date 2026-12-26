import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PublicBookingService } from './public-booking.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { criarTxMock } from '../test/prisma-mock.js';

function criarServico() {
  const { tx: txBase, query } = criarTxMock();

  const mocks = {
    barbershopSelect: vi.fn(),
    barbershopAll: vi.fn().mockResolvedValue([{ id: 'barb-1', name: 'Barbearia 1' }]),
    barbershopUserWhere: vi.fn(),
    barbershopUserInclude: vi.fn(),
    barbershopUserAll: vi.fn().mockResolvedValue([{ user: { id: 'barber-1', name: 'Barbeiro 1' } }]),
    serviceWhere: vi.fn(),
    serviceSelect: vi.fn(),
    serviceAll: vi.fn().mockResolvedValue([
      { id: 'servico-1', name: 'Corte', durationMinutes: 30, price: 30 },
    ]),
    workScheduleWhere: vi.fn(),
    workScheduleFirst: vi.fn().mockResolvedValue({
      barbershopId: 'barb-1',
      startTime: '09:00:00',
      endTime: '12:00:00',
      closed: false,
      slotIntervalMinutes: 30,
    }),
    appointmentWhere: vi.fn(),
    appointmentSelect: vi.fn(),
    appointmentAll: vi.fn().mockResolvedValue([]),
    query,
  };

  mocks.barbershopSelect.mockReturnValue({ all: mocks.barbershopAll });
  mocks.barbershopUserWhere.mockReturnValue({ include: mocks.barbershopUserInclude });
  mocks.barbershopUserInclude.mockReturnValue({ all: mocks.barbershopUserAll });
  mocks.serviceWhere.mockReturnValue({ select: mocks.serviceSelect });
  mocks.serviceSelect.mockReturnValue({ all: mocks.serviceAll });
  mocks.workScheduleWhere.mockReturnValue({ first: mocks.workScheduleFirst });
  mocks.appointmentWhere.mockReturnValue({ select: mocks.appointmentSelect });
  mocks.appointmentSelect.mockReturnValue({ all: mocks.appointmentAll });

  const orm = {
    public: {
      Barbershop: { select: mocks.barbershopSelect },
      BarbershopUser: { where: mocks.barbershopUserWhere },
      Service: { where: mocks.serviceWhere },
      WorkSchedule: { where: mocks.workScheduleWhere },
      Appointment: { where: mocks.appointmentWhere },
    },
  };

  const tx = { ...txBase, orm };

  const prisma = {
    db: {
      orm,
      transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
    },
  } as unknown as PrismaService;

  return { servico: new PublicBookingService(prisma), mocks };
}

const FUTURO = '2099-06-15';

describe('PublicBookingService', () => {
  beforeEach(() => {
    vi.useRealTimers();
  });

  it('findBarbershops lista todas as barbearias', async () => {
    const { servico, mocks } = criarServico();
    const resultado = await servico.findBarbershops();
    expect(resultado).toEqual([{ id: 'barb-1', name: 'Barbearia 1' }]);
    expect(mocks.barbershopSelect).toHaveBeenCalledWith('id', 'name');
  });

  it('findBarbers lista barbeiros ativos vinculados à barbearia', async () => {
    const { servico, mocks } = criarServico();
    const resultado = await servico.findBarbers('barb-1');
    expect(resultado).toEqual([{ id: 'barber-1', name: 'Barbeiro 1' }]);
    expect(mocks.barbershopUserWhere).toHaveBeenCalled();
    expect(mocks.barbershopUserInclude).toHaveBeenCalledWith('user', expect.any(Function));
  });

  it('findServices lista serviços ativos do barbeiro', async () => {
    const { servico, mocks } = criarServico();
    const resultado = await servico.findServices('barbeiro-1');
    expect(resultado).toEqual([
      { id: 'servico-1', name: 'Corte', durationMinutes: 30, price: 30 },
    ]);
    expect(mocks.serviceWhere).toHaveBeenCalledWith({ barberId: 'barbeiro-1', deactivatedAt: null });
    expect(mocks.serviceSelect).toHaveBeenCalledWith('id', 'name', 'durationMinutes', 'price');
  });

  it('findServices busca dentro de uma transação com app.public_booking', async () => {
    const { servico, mocks } = criarServico();
    await servico.findServices('barbeiro-1');

    expect(mocks.query).toHaveBeenCalledWith(
      expect.objectContaining({
        strings: expect.arrayContaining([expect.stringContaining("set_config('app.public_booking', ")]),
        values: ['true'],
      }),
    );
  });

  it('findAvailability gera horários livres dentro do expediente', async () => {
    const { servico } = criarServico();
    const resultado = await servico.findAvailability('barb-1', 'barber-1', FUTURO, 'SEG', 30);

    expect(resultado).toEqual([
      { startAt: new Date(`${FUTURO}T09:00:00.000Z`), endAt: new Date(`${FUTURO}T09:30:00.000Z`) },
      { startAt: new Date(`${FUTURO}T09:30:00.000Z`), endAt: new Date(`${FUTURO}T10:00:00.000Z`) },
      { startAt: new Date(`${FUTURO}T10:00:00.000Z`), endAt: new Date(`${FUTURO}T10:30:00.000Z`) },
      { startAt: new Date(`${FUTURO}T10:30:00.000Z`), endAt: new Date(`${FUTURO}T11:00:00.000Z`) },
      { startAt: new Date(`${FUTURO}T11:00:00.000Z`), endAt: new Date(`${FUTURO}T11:30:00.000Z`) },
      { startAt: new Date(`${FUTURO}T11:30:00.000Z`), endAt: new Date(`${FUTURO}T12:00:00.000Z`) },
    ]);
  });

  it('findAvailability retorna vazio quando o dia está fechado', async () => {
    const { servico, mocks } = criarServico();
    mocks.workScheduleFirst.mockResolvedValue({
      startTime: '09:00:00',
      endTime: '12:00:00',
      closed: true,
    });
    const resultado = await servico.findAvailability('barb-1', 'barber-1', FUTURO, 'SEG', 30);
    expect(resultado).toEqual([]);
  });

  it('findAvailability retorna vazio quando não existe expediente cadastrado', async () => {
    const { servico, mocks } = criarServico();
    mocks.workScheduleFirst.mockResolvedValue(null);
    const resultado = await servico.findAvailability('barb-1', 'barber-1', FUTURO, 'SEG', 30);
    expect(resultado).toEqual([]);
  });

  it('findAvailability remove candidatos que colidem com agendamento existente', async () => {
    const { servico, mocks } = criarServico();
    mocks.appointmentAll.mockResolvedValue([
      { startAt: new Date(`${FUTURO}T10:00:00.000Z`), endAt: new Date(`${FUTURO}T10:30:00.000Z`) },
    ]);
    const resultado = await servico.findAvailability('barb-1', 'barber-1', FUTURO, 'SEG', 30);

    expect(resultado).toEqual([
      { startAt: new Date(`${FUTURO}T09:00:00.000Z`), endAt: new Date(`${FUTURO}T09:30:00.000Z`) },
      { startAt: new Date(`${FUTURO}T09:30:00.000Z`), endAt: new Date(`${FUTURO}T10:00:00.000Z`) },
      { startAt: new Date(`${FUTURO}T10:30:00.000Z`), endAt: new Date(`${FUTURO}T11:00:00.000Z`) },
      { startAt: new Date(`${FUTURO}T11:00:00.000Z`), endAt: new Date(`${FUTURO}T11:30:00.000Z`) },
      { startAt: new Date(`${FUTURO}T11:30:00.000Z`), endAt: new Date(`${FUTURO}T12:00:00.000Z`) },
    ]);
  });

  it('findAvailability nao descarta o proprio agendamento quando excludeAppointmentId é informado', async () => {
    const { servico, mocks } = criarServico();
    mocks.appointmentAll.mockResolvedValue([
      {
        id: 'appt-1',
        startAt: new Date(`${FUTURO}T10:00:00.000Z`),
        endAt: new Date(`${FUTURO}T10:30:00.000Z`),
      },
    ]);
    const resultado = await servico.findAvailability(
      'barb-1',
      'barber-1',
      FUTURO,
      'SEG',
      30,
      'appt-1',
    );

    expect(resultado).toEqual([
      { startAt: new Date(`${FUTURO}T09:00:00.000Z`), endAt: new Date(`${FUTURO}T09:30:00.000Z`) },
      { startAt: new Date(`${FUTURO}T09:30:00.000Z`), endAt: new Date(`${FUTURO}T10:00:00.000Z`) },
      { startAt: new Date(`${FUTURO}T10:00:00.000Z`), endAt: new Date(`${FUTURO}T10:30:00.000Z`) },
      { startAt: new Date(`${FUTURO}T10:30:00.000Z`), endAt: new Date(`${FUTURO}T11:00:00.000Z`) },
      { startAt: new Date(`${FUTURO}T11:00:00.000Z`), endAt: new Date(`${FUTURO}T11:30:00.000Z`) },
      { startAt: new Date(`${FUTURO}T11:30:00.000Z`), endAt: new Date(`${FUTURO}T12:00:00.000Z`) },
    ]);
  });

  it('findAvailability busca os agendamentos dentro de uma transação com app.public_booking', async () => {
    const { servico, mocks } = criarServico();
    await servico.findAvailability('barb-1', 'barber-1', FUTURO, 'SEG', 30);

    expect(mocks.query).toHaveBeenCalledWith(
      expect.objectContaining({
        strings: expect.arrayContaining([expect.stringContaining("set_config('app.public_booking', ")]),
        values: ['true'],
      }),
    );
  });

  it('findAvailability rejeita quando o barbeiro não está vinculado à barbearia', async () => {
    const { servico, mocks } = criarServico();
    mocks.workScheduleFirst.mockResolvedValue({
      barbershopId: 'outra-barbearia',
      startTime: '09:00:00',
      endTime: '12:00:00',
      closed: false,
      slotIntervalMinutes: 30,
    });
    await expect(
      servico.findAvailability('barb-1', 'barber-1', FUTURO, 'SEG', 30),
    ).rejects.toThrow(BadRequestException);
  });

  it('findAvailability rejeita durationMinutes inválido', async () => {
    const { servico } = criarServico();
    await expect(
      servico.findAvailability('barb-1', 'barber-1', FUTURO, 'SEG', 0),
    ).rejects.toThrow(BadRequestException);
  });

  it('findAvailability rejeita weekday inválido', async () => {
    const { servico } = criarServico();
    await expect(
      // @ts-expect-error teste de valor inválido
      servico.findAvailability('barb-1', 'barber-1', FUTURO, 'XXX', 30),
    ).rejects.toThrow(BadRequestException);
  });

  it('findAvailability descarta horários que já passaram quando a data é hoje', async () => {
    const { servico, mocks } = criarServico();
    const hoje = new Date().toISOString().slice(0, 10);
    mocks.workScheduleFirst.mockResolvedValue({
      barbershopId: 'barb-1',
      startTime: '00:00:00',
      endTime: '23:30:00',
      closed: false,
      slotIntervalMinutes: 30,
    });
    const resultado = await servico.findAvailability('barb-1', 'barber-1', hoje, 'SEG', 30);
    const agora = new Date();
    expect(resultado.every((slot) => slot.startAt >= agora)).toBe(true);
  });
});
