import { describe, expect, it, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { WorkScheduleService } from './work-schedule.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { criarTxMock, expectSessionVar } from '../test/prisma-mock.js';

function criarServico() {
  const { tx: txBase, query } = criarTxMock();
  const mocks = {
    workScheduleWhere: vi.fn(),
    workScheduleOrderBy: vi.fn(),
    workScheduleAll: vi.fn().mockResolvedValue([]),
    workScheduleUpdateFirst: vi.fn().mockResolvedValue({ id: 'ws-1' }),
    query,
  };

  mocks.workScheduleOrderBy.mockReturnValue({ all: mocks.workScheduleAll });
  mocks.workScheduleWhere.mockImplementation(() => ({
    orderBy: mocks.workScheduleOrderBy,
    updateFirst: mocks.workScheduleUpdateFirst,
  }));

  const tx = {
    ...txBase,
    orm: { public: { WorkSchedule: { where: mocks.workScheduleWhere } } },
  };

  const prisma = {
    db: {
      transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
    },
  } as unknown as PrismaService;

  return { servico: new WorkScheduleService(prisma), mocks };
}

describe('WorkScheduleService', () => {
  it('findAll seta o contexto e lista pelo userId informado, ordenado por weekday', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll('barbeiro-1', ['schedules.readown'], 'barbeiro-1');

    expectSessionVar(mocks.query, 'app.permissions', 'schedules.readown');
    expectSessionVar(mocks.query, 'app.user_id', 'barbeiro-1');
    expect(mocks.workScheduleWhere).toHaveBeenCalledWith({ userId: 'barbeiro-1' });
    expect(mocks.workScheduleOrderBy).toHaveBeenCalled();
  });

  it('findAll rejeita pedir o userId de outro barbeiro sem schedules.readall', () => {
    const { servico } = criarServico();

    expect(() =>
      servico.findAll('outro-barbeiro', ['schedules.readown'], 'barbeiro-1'),
    ).toThrow(ForbiddenException);
  });

  it('findAll com schedules.readall permite listar o userId de outro barbeiro', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll('outro-barbeiro', ['schedules.readall'], 'barbeiro-1');

    expect(mocks.workScheduleWhere).toHaveBeenCalledWith({ userId: 'outro-barbeiro' });
  });

  it('update rejeita editar o userId de outro barbeiro sem schedules.editall', async () => {
    const { servico } = criarServico();

    await expect(
      servico.update('outro-barbeiro', 'SEG', { closed: true }, ['schedules.editown'], 'barbeiro-1'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('update converte HH:mm pra string com segundos e atualiza pela chave composta userId+weekday', async () => {
    const { servico, mocks } = criarServico();

    await servico.update(
      'barbeiro-1',
      'SEG',
      { startTime: '09:00', endTime: '18:00', closed: false },
      ['schedules.editown'],
      'barbeiro-1',
    );

    expect(mocks.workScheduleWhere).toHaveBeenCalledWith({ userId: 'barbeiro-1', weekday: 'SEG' });
    expect(mocks.workScheduleUpdateFirst).toHaveBeenCalledWith({
      startTime: '09:00:00',
      endTime: '18:00:00',
      closed: false,
    });
  });

  it('update aceita mudar só o closed, sem mexer nos horários', async () => {
    const { servico, mocks } = criarServico();

    await servico.update('barbeiro-1', 'DOM', { closed: true }, ['schedules.editown'], 'barbeiro-1');

    expect(mocks.workScheduleWhere).toHaveBeenCalledWith({ userId: 'barbeiro-1', weekday: 'DOM' });
    expect(mocks.workScheduleUpdateFirst).toHaveBeenCalledWith({ closed: true });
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

    expect(mocks.workScheduleWhere).toHaveBeenCalledWith({ userId: 'barbeiro-1', weekday: 'SEG' });
    expect(mocks.workScheduleUpdateFirst).toHaveBeenCalledWith({ slotIntervalMinutes: 15 });
  });
});
