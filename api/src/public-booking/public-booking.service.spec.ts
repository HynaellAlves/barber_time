import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PublicBookingService } from './public-booking.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarServico() {
  const mocks = {
    barbershopFindMany: vi.fn().mockResolvedValue([{ id: 'barb-1', name: 'Barbearia 1' }]),
    barbershopUserFindMany: vi.fn().mockResolvedValue([
      { user: { id: 'barber-1', name: 'Barbeiro 1' } },
    ]),
    serviceFindMany: vi.fn().mockResolvedValue([
      { id: 'servico-1', name: 'Corte', durationMinutes: 30, price: 30 },
    ]),
    workScheduleFindUnique: vi.fn().mockResolvedValue({
      barbershopId: 'barb-1',
      startTime: new Date('1970-01-01T09:00:00.000Z'),
      endTime: new Date('1970-01-01T12:00:00.000Z'),
      closed: false,
      slotIntervalMinutes: 30,
    }),
    appointmentFindMany: vi.fn().mockResolvedValue([]),
    executeRawUnsafe: vi.fn().mockResolvedValue(undefined),
  };

  const tx = {
    appointment: { findMany: mocks.appointmentFindMany },
    $executeRawUnsafe: mocks.executeRawUnsafe,
  };

  const prisma = {
    barbershop: { findMany: mocks.barbershopFindMany },
    barbershopUser: {
      findMany: mocks.barbershopUserFindMany,
    },
    service: { findMany: mocks.serviceFindMany },
    workSchedule: { findUnique: mocks.workScheduleFindUnique },
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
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
    expect(mocks.barbershopFindMany).toHaveBeenCalledWith({
      select: { id: true, name: true },
    });
  });

  it('findBarbers lista barbeiros ativos vinculados à barbearia', async () => {
    const { servico, mocks } = criarServico();
    const resultado = await servico.findBarbers('barb-1');
    expect(resultado).toEqual([{ id: 'barber-1', name: 'Barbeiro 1' }]);
    expect(mocks.barbershopUserFindMany).toHaveBeenCalledWith({
      where: { barbershopId: 'barb-1', user: { role: 'BARBER', deactivatedAt: null } },
      select: { user: { select: { id: true, name: true } } },
    });
  });

  it('findServices lista serviços ativos da barbearia', async () => {
    const { servico, mocks } = criarServico();
    const resultado = await servico.findServices('barb-1');
    expect(resultado).toEqual([
      { id: 'servico-1', name: 'Corte', durationMinutes: 30, price: 30 },
    ]);
    expect(mocks.serviceFindMany).toHaveBeenCalledWith({
      where: { barbershopId: 'barb-1', deactivatedAt: null },
      select: { id: true, name: true, durationMinutes: true, price: true },
    });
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
    mocks.workScheduleFindUnique.mockResolvedValue({
      startTime: new Date('1970-01-01T09:00:00.000Z'),
      endTime: new Date('1970-01-01T12:00:00.000Z'),
      closed: true,
    });
    const resultado = await servico.findAvailability('barb-1', 'barber-1', FUTURO, 'SEG', 30);
    expect(resultado).toEqual([]);
  });

  it('findAvailability retorna vazio quando não existe expediente cadastrado', async () => {
    const { servico, mocks } = criarServico();
    mocks.workScheduleFindUnique.mockResolvedValue(null);
    const resultado = await servico.findAvailability('barb-1', 'barber-1', FUTURO, 'SEG', 30);
    expect(resultado).toEqual([]);
  });

  it('findAvailability remove candidatos que colidem com agendamento existente', async () => {
    const { servico, mocks } = criarServico();
    mocks.appointmentFindMany.mockResolvedValue([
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

  it('findAvailability busca os agendamentos dentro de uma transação com app.public_booking', async () => {
    const { servico, mocks } = criarServico();
    await servico.findAvailability('barb-1', 'barber-1', FUTURO, 'SEG', 30);

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith(
      "SET LOCAL app.public_booking = 'true'",
    );
  });

  it('findAvailability rejeita quando o barbeiro não está vinculado à barbearia', async () => {
    const { servico, mocks } = criarServico();
    mocks.workScheduleFindUnique.mockResolvedValue({
      barbershopId: 'outra-barbearia',
      startTime: new Date('1970-01-01T09:00:00.000Z'),
      endTime: new Date('1970-01-01T12:00:00.000Z'),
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
    mocks.workScheduleFindUnique.mockResolvedValue({
      barbershopId: 'barb-1',
      startTime: new Date('1970-01-01T00:00:00.000Z'),
      endTime: new Date('1970-01-01T23:30:00.000Z'),
      closed: false,
      slotIntervalMinutes: 30,
    });
    const resultado = await servico.findAvailability('barb-1', 'barber-1', hoje, 'SEG', 30);
    const agora = new Date();
    expect(resultado.every((slot) => slot.startAt >= agora)).toBe(true);
  });
});
