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
    userFirstTop: vi.fn(),
    userWhereTx: vi.fn(),
    userUpdateFirstTx: vi.fn().mockResolvedValue({}),
    userSelectTx: vi.fn(),
    userIncludeCredentialTx: vi.fn(),
    userFirstOrThrowTx: vi.fn().mockResolvedValue({ id: 'user-1', role: 'ADMIN' }),
    credentialWhereTx: vi.fn(),
    credentialUpdateFirstTx: vi.fn().mockResolvedValue({}),
    workScheduleCreateAllTx: vi.fn().mockResolvedValue({ count: 7 }),
    query,
  };

  mocks.userWhereTop.mockReturnValue({ first: mocks.userFirstTop });

  mocks.userWhereTx.mockReturnValue({
    updateFirst: mocks.userUpdateFirstTx,
    select: mocks.userSelectTx,
  });
  mocks.userSelectTx.mockReturnValue({ include: mocks.userIncludeCredentialTx });
  mocks.userIncludeCredentialTx.mockReturnValue({ firstOrThrow: mocks.userFirstOrThrowTx });

  mocks.credentialWhereTx.mockReturnValue({ updateFirst: mocks.credentialUpdateFirstTx });

  const orm = {
    public: {
      User: { where: mocks.userWhereTx },
      Credential: { where: mocks.credentialWhereTx },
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

  it('BARBER -> ADMIN remove o vinculo de barbershop existente', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({ id: 'user-1', role: 'BARBER', barbershopId: 'barb-1' });

    await servico.update('user-1', { role: 'ADMIN' }, ['users.edit']);

    expect(mocks.userUpdateFirstTx).toHaveBeenCalledWith(
      expect.objectContaining({ barbershopId: null }),
    );
  });

  it('ADMIN -> BARBER exige barbershopId quando nao ha vinculo existente', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopId: null });

    await expect(servico.update('user-1', { role: 'BARBER' }, ['users.edit'])).rejects.toThrow(
      BadRequestException,
    );
  });

  it('ADMIN -> BARBER funciona quando barbershopId e informado', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopId: null });

    await servico.update('user-1', { role: 'BARBER', barbershopId: 'barb-1' }, ['users.edit']);

    expect(mocks.userUpdateFirstTx).toHaveBeenCalledWith(
      expect.objectContaining({ barbershopId: 'barb-1' }),
    );
    expect(mocks.workScheduleCreateAllTx).toHaveBeenCalledWith(
      expect.any(Array),
      expect.objectContaining({ onConflict: 'skip' }),
    );
  });

  it('BARBER -> BARBER so troca a barbershop, sobrescrevendo o vinculo antigo', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({ id: 'user-1', role: 'BARBER', barbershopId: 'barb-antiga' });

    await servico.update('user-1', { role: 'BARBER', barbershopId: 'barb-1' }, ['users.edit']);

    expect(mocks.userUpdateFirstTx).toHaveBeenCalledWith(
      expect.objectContaining({ barbershopId: 'barb-1' }),
    );
  });

  it('sem mudanca de role nao mexe no vinculo', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopId: null });

    await servico.update('user-1', { name: 'Novo Nome' }, ['users.edit']);

    expect(mocks.userUpdateFirstTx).not.toHaveBeenCalledWith(
      expect.objectContaining({ barbershopId: expect.anything() }),
    );
  });

  it('rejeita ADMIN com barbershopId informado', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopId: null });

    await expect(
      servico.update('user-1', { role: 'ADMIN', barbershopId: 'barb-1' }, ['users.edit']),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejeita barbershopId inexistente (violação de FK)', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirstTop.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbershopId: null });
    mocks.userUpdateFirstTx.mockRejectedValueOnce(criarErroFk());

    await expect(
      servico.update('user-1', { role: 'BARBER', barbershopId: 'inexistente' }, ['users.edit']),
    ).rejects.toThrow(BadRequestException);
  });
});
