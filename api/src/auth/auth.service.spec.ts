import { afterEach, describe, expect, it, vi } from 'vitest';
import { UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { JwtService } from '@nestjs/jwt';

vi.mock('argon2', () => ({
  verify: vi.fn(),
}));

afterEach(() => {
  vi.clearAllMocks();
});

function criarServico() {
  const mocks = {
    credentialFindUnique: vi.fn(),
    sessionCreate: vi.fn().mockResolvedValue({}),
  };

  const prisma = {
    credential: { findUnique: mocks.credentialFindUnique },
    session: { create: mocks.sessionCreate },
    user: { findUnique: vi.fn() },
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
    mocks.credentialFindUnique.mockResolvedValue(credencialFixture);
    vi.mocked(argon2.verify).mockResolvedValue(true as never);

    const result = await servico.login('ana@exemplo.com', 'password-certa');

    expect(result).toEqual({ token: 'token-fixo' });
    expect(mocks.sessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'user-1', token: 'token-fixo' }),
      }),
    );
  });

  it('email certo e password errada: rejeita com mensagem generica e nao cria session', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFindUnique.mockResolvedValue(credencialFixture);
    vi.mocked(argon2.verify).mockResolvedValue(false as never);

    await expect(servico.login('ana@exemplo.com', 'password-errada')).rejects.toThrow(
      new UnauthorizedException('Email ou password inválidos.'),
    );
    expect(mocks.sessionCreate).not.toHaveBeenCalled();
  });

  it('email errado: rejeita com mensagem generica sem checar a password', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFindUnique.mockResolvedValue(null);

    await expect(servico.login('nao-existe@exemplo.com', 'qualquer-password')).rejects.toThrow(
      new UnauthorizedException('Email ou password inválidos.'),
    );
    expect(argon2.verify).not.toHaveBeenCalled();
    expect(mocks.sessionCreate).not.toHaveBeenCalled();
  });

  it('email errado e password errada: rejeita com a mesma mensagem generica', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFindUnique.mockResolvedValue(null);

    await expect(servico.login('nao-existe@exemplo.com', 'password-errada')).rejects.toThrow(
      new UnauthorizedException('Email ou password inválidos.'),
    );
    expect(mocks.sessionCreate).not.toHaveBeenCalled();
  });

  it('usuario desativado, mesmo com credenciais corretas: rejeita e nao cria session', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFindUnique.mockResolvedValue({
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
