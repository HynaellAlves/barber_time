import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserService } from './user.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';

vi.mock('argon2', () => ({ hash: vi.fn().mockResolvedValue('hash-fake') }));

function criarErroFk() {
  return new Prisma.PrismaClientKnownRequestError('Foreign key constraint failed', {
    code: 'P2003',
    clientVersion: 'test',
  });
}

function criarServico() {
  const mocks = {
    userFindUnique: vi.fn(),
    userUpdate: vi.fn().mockResolvedValue({}),
    userFindUniqueOrThrow: vi.fn().mockResolvedValue({ id: 'user-1', role: 'ADMIN' }),
    barbershopUserUpsert: vi.fn().mockResolvedValue({}),
    barbershopUserDeleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    workScheduleCreateMany: vi.fn().mockResolvedValue({ count: 7 }),
    executeRawUnsafe: vi.fn().mockResolvedValue(undefined),
  };

  const tx = {
    user: { update: mocks.userUpdate, findUniqueOrThrow: mocks.userFindUniqueOrThrow },
    barbershopUser: {
      upsert: mocks.barbershopUserUpsert,
      deleteMany: mocks.barbershopUserDeleteMany,
    },
    workSchedule: { createMany: mocks.workScheduleCreateMany },
    $executeRawUnsafe: mocks.executeRawUnsafe,
  };

  const prisma = {
    user: { findUnique: mocks.userFindUnique },
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { servico: new UserService(prisma), mocks };
}

describe('UserService.update — troca de cargo', () => {
  beforeEach(() => vi.clearAllMocks());

  it('BARBER -> ADMIN remove o link existente de barbershop', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({
      id: 'user-1',
      role: 'BARBER',
      barbershopLinks: [{ barbershopId: 'barb-1' }],
    });

    await servico.update('user-1', { role: 'ADMIN' }, ['users.edit']);

    expect(mocks.barbershopUserDeleteMany).toHaveBeenCalledWith({ where: { userId: 'user-1' } });
    expect(mocks.barbershopUserUpsert).not.toHaveBeenCalled();
  });

  it('ADMIN -> BARBER exige barbershopId quando nao ha link existente', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopLinks: [] });

    await expect(servico.update('user-1', { role: 'BARBER' }, ['users.edit'])).rejects.toThrow(
      BadRequestException,
    );
  });

  it('ADMIN -> BARBER funciona quando barbershopId e informado', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopLinks: [] });

    await servico.update('user-1', { role: 'BARBER', barbershopId: 'barb-1' }, ['users.edit']);

    expect(mocks.barbershopUserUpsert).toHaveBeenCalledWith({
      where: { barbershopId_userId: { barbershopId: 'barb-1', userId: 'user-1' } },
      update: {},
      create: { barbershopId: 'barb-1', userId: 'user-1' },
    });
    expect(mocks.barbershopUserDeleteMany).not.toHaveBeenCalled();
    expect(mocks.workScheduleCreateMany).toHaveBeenCalledWith(
      expect.objectContaining({ skipDuplicates: true }),
    );
  });

  it('BARBER -> BARBER so troca a barbershop, sem remover o link antes', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({
      id: 'user-1',
      role: 'BARBER',
      barbershopLinks: [{ barbershopId: 'barb-antiga' }],
    });

    await servico.update('user-1', { role: 'BARBER', barbershopId: 'barb-1' }, ['users.edit']);

    expect(mocks.barbershopUserDeleteMany).not.toHaveBeenCalled();
    expect(mocks.barbershopUserUpsert).toHaveBeenCalled();
  });

  it('sem mudanca de role nao mexe no link', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({
      id: 'user-1',
      role: 'ADMIN',
      barbershopLinks: [],
    });

    await servico.update('user-1', { name: 'Novo Nome' }, ['users.edit']);

    expect(mocks.barbershopUserDeleteMany).not.toHaveBeenCalled();
    expect(mocks.barbershopUserUpsert).not.toHaveBeenCalled();
  });

  it('rejeita ADMIN com barbershopId informado', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopLinks: [] });

    await expect(
      servico.update('user-1', { role: 'ADMIN', barbershopId: 'barb-1' }, ['users.edit']),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejeita barbershopId inexistente (violação de FK)', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopLinks: [] });
    mocks.barbershopUserUpsert.mockRejectedValueOnce(criarErroFk());

    await expect(
      servico.update('user-1', { role: 'BARBER', barbershopId: 'inexistente' }, ['users.edit']),
    ).rejects.toThrow(BadRequestException);
  });
});
