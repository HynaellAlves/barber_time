import { describe, expect, it, vi } from 'vitest';
import { WorkScheduleService } from './work-schedule.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarServico() {
  const mocks = {
    workScheduleFindMany: vi.fn().mockResolvedValue([]),
    workScheduleUpdate: vi.fn().mockResolvedValue({ id: 'ws-1' }),
    executeRawUnsafe: vi.fn().mockResolvedValue(undefined),
  };

  const tx = {
    workSchedule: {
      findMany: mocks.workScheduleFindMany,
      update: mocks.workScheduleUpdate,
    },
    $executeRawUnsafe: mocks.executeRawUnsafe,
  };

  const prisma = {
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { servico: new WorkScheduleService(prisma), mocks };
}

describe('WorkScheduleService', () => {
  it('findAll seta o contexto e lista pelo userId informado, ordenado por weekday', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll('barbeiro-1', ['schedules.readown'], 'barbeiro-1');

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'schedules.readown'");
    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.user_id = 'barbeiro-1'");
    expect(mocks.workScheduleFindMany).toHaveBeenCalledWith({
      where: { userId: 'barbeiro-1' },
      orderBy: { weekday: 'asc' },
    });
  });

  it('update converte HH:mm pra Date e atualiza pela chave composta userId+weekday', async () => {
    const { servico, mocks } = criarServico();

    await servico.update(
      'barbeiro-1',
      'SEG',
      { startTime: '09:00', endTime: '18:00', closed: false },
      ['schedules.editown'],
      'barbeiro-1',
    );

    expect(mocks.workScheduleUpdate).toHaveBeenCalledWith({
      where: { userId_weekday: { userId: 'barbeiro-1', weekday: 'SEG' } },
      data: {
        startTime: new Date('1970-01-01T09:00:00Z'),
        endTime: new Date('1970-01-01T18:00:00Z'),
        closed: false,
      },
    });
  });

  it('update aceita mudar só o closed, sem mexer nos horários', async () => {
    const { servico, mocks } = criarServico();

    await servico.update('barbeiro-1', 'DOM', { closed: true }, ['schedules.editown'], 'barbeiro-1');

    expect(mocks.workScheduleUpdate).toHaveBeenCalledWith({
      where: { userId_weekday: { userId: 'barbeiro-1', weekday: 'DOM' } },
      data: { closed: true },
    });
  });

  it('update aceita mudar o slotIntervalMinutes', async () => {
    const { servico, mocks } = criarServico();

    await servico.update(
      'barbeiro-1',
      'SEG',
      { slotIntervalMinutes: 15 },
      ['schedules.editown'],
      'barbeiro-1',
    );

    expect(mocks.workScheduleUpdate).toHaveBeenCalledWith({
      where: { userId_weekday: { userId: 'barbeiro-1', weekday: 'SEG' } },
      data: { slotIntervalMinutes: 15 },
    });
  });
});
