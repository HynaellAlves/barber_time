import { afterEach, describe, expect, it, vi } from 'vitest';
import { UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { JwtService } from '@nestjs/jwt';
import { criarTxMock } from '../test/prisma-mock.js';

vi.mock('argon2', () => ({
  verify: vi.fn(),
}));

afterEach(() => {
  vi.clearAllMocks();
});

function criarServico() {
  const { tx: txBase, query } = criarTxMock();

  const mocks = {
    credentialWhere: vi.fn(),
    credentialInclude: vi.fn(),
    credentialFirst: vi.fn(),
    sessionCreate: vi.fn().mockResolvedValue({}),
    userWhere: vi.fn(),
    userInclude: vi.fn(),
    userFirst: vi.fn(),
    barbershopUserWhere: vi.fn(),
    barbershopUserSelect: vi.fn(),
    barbershopUserAll: vi.fn().mockResolvedValue([]),
    query,
  };

  mocks.credentialWhere.mockReturnValue({ include: mocks.credentialInclude });
  mocks.credentialInclude.mockReturnValue({ first: mocks.credentialFirst });
  mocks.userWhere.mockReturnValue({ include: mocks.userInclude });
  mocks.userInclude.mockReturnValue({ first: mocks.userFirst });
  mocks.barbershopUserWhere.mockReturnValue({ select: mocks.barbershopUserSelect });
  mocks.barbershopUserSelect.mockReturnValue({ all: mocks.barbershopUserAll });

  const orm = {
    public: {
      Credential: { where: mocks.credentialWhere },
      Session: { create: mocks.sessionCreate },
      User: { where: mocks.userWhere },
      BarbershopUser: { where: mocks.barbershopUserWhere },
    },
  };

  const tx = { ...txBase, orm };

  const prisma = {
    db: {
      orm,
      transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
    },
  } as unknown as PrismaService;

  const jwtService = {
    signAsync: vi.fn().mockResolvedValue('token-fixo'),
  } as unknown as JwtService;

  return { servico: new AuthService(prisma, jwtService), mocks };
}

const credencialFixture = {
  email: 'ana@exemplo.com',
  password: 'hash-armazenado',
  user: { id: 'user-1', role: 'GERENTE', deactivatedAt: null },
};

describe('AuthService.login', () => {
  it('email certo e password certa: retorna token e cria session', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFirst.mockResolvedValue(credencialFixture);
    vi.mocked(argon2.verify).mockResolvedValue(true as never);

    const result = await servico.login('ana@exemplo.com', 'password-certa');

    expect(result).toEqual({ token: 'token-fixo' });
    expect(mocks.sessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', token: 'token-fixo' }),
    );
  });

  it('email certo e password errada: rejeita com mensagem generica e nao cria session', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFirst.mockResolvedValue(credencialFixture);
    vi.mocked(argon2.verify).mockResolvedValue(false as never);

    await expect(servico.login('ana@exemplo.com', 'password-errada')).rejects.toThrow(
      new UnauthorizedException('Email ou password inválidos.'),
    );
    expect(mocks.sessionCreate).not.toHaveBeenCalled();
  });

  it('email errado: rejeita com mensagem generica sem checar a password', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFirst.mockResolvedValue(null);

    await expect(servico.login('nao-existe@exemplo.com', 'qualquer-password')).rejects.toThrow(
      new UnauthorizedException('Email ou password inválidos.'),
    );
    expect(argon2.verify).not.toHaveBeenCalled();
    expect(mocks.sessionCreate).not.toHaveBeenCalled();
  });

  it('email errado e password errada: rejeita com a mesma mensagem generica', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFirst.mockResolvedValue(null);

    await expect(servico.login('nao-existe@exemplo.com', 'password-errada')).rejects.toThrow(
      new UnauthorizedException('Email ou password inválidos.'),
    );
    expect(mocks.sessionCreate).not.toHaveBeenCalled();
  });

  it('usuario desativado, mesmo com credenciais corretas: rejeita e nao cria session', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFirst.mockResolvedValue({
      ...credencialFixture,
      user: { ...credencialFixture.user, deactivatedAt: new Date() },
    });
    vi.mocked(argon2.verify).mockResolvedValue(true as never);

    await expect(servico.login('ana@exemplo.com', 'password-certa')).rejects.toThrow(
      new UnauthorizedException('Usuário desativado.'),
    );
    expect(mocks.sessionCreate).not.toHaveBeenCalled();
  });
});

describe('AuthService.me', () => {
  it('devolve o perfil com barbershopLinks do proprio usuario, via app.user_id', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirst.mockResolvedValue({
      name: 'Ana',
      role: 'BARBER',
      credential: { email: 'ana@exemplo.com' },
    });
    mocks.barbershopUserAll.mockResolvedValue([{ barbershopId: 'barb-1' }]);

    const result = await servico.me('user-1', ['schedule.read']);

    expect(mocks.query).toHaveBeenCalledWith(
      expect.objectContaining({
        strings: expect.arrayContaining([expect.stringContaining("set_config('app.user_id', ")]),
        values: ['user-1'],
      }),
    );
    expect(mocks.barbershopUserWhere).toHaveBeenCalledWith({ userId: 'user-1' });
    expect(mocks.barbershopUserSelect).toHaveBeenCalledWith('barbershopId');
    expect(result).toEqual({
      name: 'Ana',
      email: 'ana@exemplo.com',
      role: 'BARBER',
      permissions: ['schedule.read'],
      barbershopLinks: [{ barbershopId: 'barb-1' }],
    });
  });

  it('rejeita quando o usuario nao existe', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirst.mockResolvedValue(null);

    await expect(servico.me('inexistente', [])).rejects.toThrow(UnauthorizedException);
    expect(mocks.barbershopUserAll).not.toHaveBeenCalled();
  });
});
