import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserService } from './user.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

vi.mock('argon2', () => ({ hash: vi.fn().mockResolvedValue('hash-fake') }));

function criarServico() {
  const mocks = {
    userFindUnique: vi.fn(),
    userUpdate: vi.fn().mockResolvedValue({}),
    userFindUniqueOrThrow: vi.fn().mockResolvedValue({ id: 'user-1', role: 'ADMIN' }),
    barbeariaFindUnique: vi.fn().mockResolvedValue({ id: 'barb-1' }),
    barbeariaUsuarioUpsert: vi.fn().mockResolvedValue({}),
    barbeariaUsuarioDeleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    executeRawUnsafe: vi.fn().mockResolvedValue(undefined),
  };

  const tx = {
    user: { update: mocks.userUpdate, findUniqueOrThrow: mocks.userFindUniqueOrThrow },
    barbearia: { findUnique: mocks.barbeariaFindUnique },
    barbeariaUsuario: {
      upsert: mocks.barbeariaUsuarioUpsert,
      deleteMany: mocks.barbeariaUsuarioDeleteMany,
    },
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

  it('BARBEIRO -> ADMIN remove o vinculo existente de barbearia', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({
      id: 'user-1',
      role: 'BARBEIRO',
      barbeariaVinculos: [{ barbeariaId: 'barb-1' }],
    });

    await servico.update('user-1', { role: 'ADMIN' }, ['usuarios.editar']);

    expect(mocks.barbeariaUsuarioDeleteMany).toHaveBeenCalledWith({ where: { userId: 'user-1' } });
    expect(mocks.barbeariaUsuarioUpsert).not.toHaveBeenCalled();
  });

  it('ADMIN -> BARBEIRO exige barbeariaId quando nao ha vinculo existente', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbeariaVinculos: [] });

    await expect(servico.update('user-1', { role: 'BARBEIRO' }, ['usuarios.editar'])).rejects.toThrow(
      BadRequestException,
    );
  });

  it('ADMIN -> BARBEIRO funciona quando barbeariaId e informado', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbeariaVinculos: [] });

    await servico.update('user-1', { role: 'BARBEIRO', barbeariaId: 'barb-1' }, ['usuarios.editar']);

    expect(mocks.barbeariaUsuarioUpsert).toHaveBeenCalledWith({
      where: { barbeariaId_userId: { barbeariaId: 'barb-1', userId: 'user-1' } },
      update: {},
      create: { barbeariaId: 'barb-1', userId: 'user-1' },
    });
    expect(mocks.barbeariaUsuarioDeleteMany).not.toHaveBeenCalled();
  });

  it('BARBEIRO -> BARBEIRO so troca a barbearia, sem remover o vinculo antes', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({
      id: 'user-1',
      role: 'BARBEIRO',
      barbeariaVinculos: [{ barbeariaId: 'barb-antiga' }],
    });

    await servico.update('user-1', { role: 'BARBEIRO', barbeariaId: 'barb-1' }, ['usuarios.editar']);

    expect(mocks.barbeariaUsuarioDeleteMany).not.toHaveBeenCalled();
    expect(mocks.barbeariaUsuarioUpsert).toHaveBeenCalled();
  });

  it('sem mudanca de role nao mexe no vinculo', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({
      id: 'user-1',
      role: 'ADMIN',
      barbeariaVinculos: [],
    });

    await servico.update('user-1', { nome: 'Novo Nome' }, ['usuarios.editar']);

    expect(mocks.barbeariaUsuarioDeleteMany).not.toHaveBeenCalled();
    expect(mocks.barbeariaUsuarioUpsert).not.toHaveBeenCalled();
  });

  it('rejeita ADMIN com barbeariaId informado', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFindUnique.mockResolvedValue({ id: 'user-1', role: 'ADMIN', barbeariaVinculos: [] });

    await expect(
      servico.update('user-1', { role: 'ADMIN', barbeariaId: 'barb-1' }, ['usuarios.editar']),
    ).rejects.toThrow(BadRequestException);
  });
});
