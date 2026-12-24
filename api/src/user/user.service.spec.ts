import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserService } from './user.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { criarTxMock } from '../test/prisma-mock.js';

vi.mock('argon2', () => ({ hash: vi.fn().mockResolvedValue('hash-fake') }));

function criarErroFk() {
  return { sqlState: '23503' };
}

function criarServico() {
  const { tx: txBase, query } = criarTxMock();

  const mocks = {
    userWhereTop: vi.fn(),
    userIncludeTop: vi.fn(),
    userFirstTop: vi.fn(),
    userWhereTx: vi.fn(),
    userUpdateFirstTx: vi.fn().mockResolvedValue({}),
    userSelectTx: vi.fn(),
    userIncludeCredentialTx: vi.fn(),
    userIncludeLinksTx: vi.fn(),
    userFirstOrThrowTx: vi.fn().mockResolvedValue({ id: 'user-1', role: 'ADMIN' }),
    credentialWhereTx: vi.fn(),
    credentialUpdateFirstTx: vi.fn().mockResolvedValue({}),
    barbershopUserWhereTx: vi.fn(),
    barbershopUserDeleteAllTx: vi.fn().mockResolvedValue({ count: 1 }),
    barbershopUserUpsertTx: vi.fn().mockResolvedValue({}),
    workScheduleCreateAllTx: vi.fn().mockResolvedValue({ count: 7 }),
    query,
  };

  mocks.userWhereTop.mockReturnValue({ include: mocks.userIncludeTop });
  mocks.userIncludeTop.mockReturnValue({ first: mocks.userFirstTop });

  mocks.userWhereTx.mockReturnValue({
    updateFirst: mocks.userUpdateFirstTx,
    select: mocks.userSelectTx,
  });
  mocks.userSelectTx.mockReturnValue({ include: mocks.userIncludeCredentialTx });
  mocks.userIncludeCredentialTx.mockReturnValue({ include: mocks.userIncludeLinksTx });
  mocks.userIncludeLinksTx.mockReturnValue({ firstOrThrow: mocks.userFirstOrThrowTx });

  mocks.credentialWhereTx.mockReturnValue({ updateFirst: mocks.credentialUpdateFirstTx });
  mocks.barbershopUserWhereTx.mockReturnValue({ deleteAll: mocks.barbershopUserDeleteAllTx });

  const orm = {
    public: {
      User: { where: mocks.userWhereTx },
      Credential: { where: mocks.credentialWhereTx },
      BarbershopUser: {
        where: mocks.barbershopUserWhereTx,
        upsert: mocks.barbershopUserUpsertTx,
        createAll: mocks.workScheduleCreateAllTx,
      },
      WorkSchedule: { createAll: mocks.workScheduleCreateAllTx },
    },
  };

  const tx = { ...txBase, orm };

  const prisma = {
    db: {
      orm: { public: { User: { where: mocks.userWhereTop } } },
      transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
    },
  } as unknown as PrismaService;

  return { servico: new UserService(prisma), mocks };
}

describe('UserService.update — troca de cargo', () => {
  beforeEach(() => vi.clearAllMocks());

  it('BARBER -> ADMIN remove o link existente de barbershop', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({
      id: 'user-1',
      role: 'BARBER',
      barbershopUsers: [{ barbershopId: 'barb-1' }],
    });

    await servico.update('user-1', { role: 'ADMIN' }, ['users.edit']);

    expect(mocks.barbershopUserWhereTx).toHaveBeenCalledWith({ userId: 'user-1' });
    expect(mocks.barbershopUserDeleteAllTx).toHaveBeenCalled();
    expect(mocks.barbershopUserUpsertTx).not.toHaveBeenCalled();
  });

  it('ADMIN -> BARBER exige barbershopId quando nao ha link existente', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopUsers: [] });

    await expect(servico.update('user-1', { role: 'BARBER' }, ['users.edit'])).rejects.toThrow(
      BadRequestException,
    );
  });

  it('ADMIN -> BARBER funciona quando barbershopId e informado', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopUsers: [] });

    await servico.update('user-1', { role: 'BARBER', barbershopId: 'barb-1' }, ['users.edit']);

    expect(mocks.barbershopUserUpsertTx).toHaveBeenCalledWith({
      create: { barbershopId: 'barb-1', userId: 'user-1' },
      update: {},
      conflictOn: ['barbershopId', 'userId'],
    });
    expect(mocks.barbershopUserDeleteAllTx).not.toHaveBeenCalled();
    expect(mocks.workScheduleCreateAllTx).toHaveBeenCalledWith(
      expect.any(Array),
      expect.objectContaining({ onConflict: 'skip' }),
    );
  });

  it('BARBER -> BARBER so troca a barbershop, sem remover o link antes', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({
      id: 'user-1',
      role: 'BARBER',
      barbershopUsers: [{ barbershopId: 'barb-antiga' }],
    });

    await servico.update('user-1', { role: 'BARBER', barbershopId: 'barb-1' }, ['users.edit']);

    expect(mocks.barbershopUserDeleteAllTx).not.toHaveBeenCalled();
    expect(mocks.barbershopUserUpsertTx).toHaveBeenCalled();
  });

  it('sem mudanca de role nao mexe no link', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({
      id: 'user-1',
      role: 'ADMIN',
      barbershopUsers: [],
    });

    await servico.update('user-1', { name: 'Novo Nome' }, ['users.edit']);

    expect(mocks.barbershopUserDeleteAllTx).not.toHaveBeenCalled();
    expect(mocks.barbershopUserUpsertTx).not.toHaveBeenCalled();
  });

  it('rejeita ADMIN com barbershopId informado', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopUsers: [] });

    await expect(
      servico.update('user-1', { role: 'ADMIN', barbershopId: 'barb-1' }, ['users.edit']),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejeita barbershopId inexistente (violação de FK)', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopUsers: [] });
    mocks.barbershopUserUpsertTx.mockRejectedValueOnce(criarErroFk());

    await expect(
      servico.update('user-1', { role: 'BARBER', barbershopId: 'inexistente' }, ['users.edit']),
    ).rejects.toThrow(BadRequestException);
  });
});
