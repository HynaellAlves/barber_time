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
  const prisma = {
    credencial: { findUnique: vi.fn() },
    sessao: { create: vi.fn().mockResolvedValue({}) },
    user: { findUnique: vi.fn() },
  } as unknown as PrismaService;

  const jwtService = {
    signAsync: vi.fn().mockResolvedValue('token-fixo'),
  } as unknown as JwtService;

  return { servico: new AuthService(prisma, jwtService), prisma, jwtService };
}

const credencialFixture = {
  email: 'ana@exemplo.com',
  senha: 'hash-armazenado',
  user: { id: 'user-1', role: 'GERENTE', desactiveAt: null },
};

describe('AuthService.login', () => {
  it('email certo e senha certa: retorna token e cria sessao', async () => {
    const { servico, prisma } = criarServico();
    vi.mocked(prisma.credencial.findUnique).mockResolvedValue(credencialFixture as never);
    vi.mocked(argon2.verify).mockResolvedValue(true as never);

    const resultado = await servico.login('ana@exemplo.com', 'senha-certa');

    expect(resultado).toEqual({ token: 'token-fixo' });
    expect(prisma.sessao.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'user-1', token: 'token-fixo' }),
      }),
    );
  });

  it('email certo e senha errada: rejeita com mensagem generica e nao cria sessao', async () => {
    const { servico, prisma } = criarServico();
    vi.mocked(prisma.credencial.findUnique).mockResolvedValue(credencialFixture as never);
    vi.mocked(argon2.verify).mockResolvedValue(false as never);

    await expect(servico.login('ana@exemplo.com', 'senha-errada')).rejects.toThrow(
      new UnauthorizedException('Email ou senha inválidos.'),
    );
    expect(prisma.sessao.create).not.toHaveBeenCalled();
  });

  it('email errado: rejeita com mensagem generica sem checar a senha', async () => {
    const { servico, prisma } = criarServico();
    vi.mocked(prisma.credencial.findUnique).mockResolvedValue(null);

    await expect(servico.login('nao-existe@exemplo.com', 'qualquer-senha')).rejects.toThrow(
      new UnauthorizedException('Email ou senha inválidos.'),
    );
    expect(argon2.verify).not.toHaveBeenCalled();
    expect(prisma.sessao.create).not.toHaveBeenCalled();
  });

  it('email errado e senha errada: rejeita com a mesma mensagem generica', async () => {
    const { servico, prisma } = criarServico();
    vi.mocked(prisma.credencial.findUnique).mockResolvedValue(null);

    await expect(servico.login('nao-existe@exemplo.com', 'senha-errada')).rejects.toThrow(
      new UnauthorizedException('Email ou senha inválidos.'),
    );
    expect(prisma.sessao.create).not.toHaveBeenCalled();
  });

  it('usuario desativado, mesmo com credenciais corretas: rejeita e nao cria sessao', async () => {
    const { servico, prisma } = criarServico();
    vi.mocked(prisma.credencial.findUnique).mockResolvedValue({
      ...credencialFixture,
      user: { ...credencialFixture.user, desactiveAt: new Date() },
    } as never);
    vi.mocked(argon2.verify).mockResolvedValue(true as never);

    await expect(servico.login('ana@exemplo.com', 'senha-certa')).rejects.toThrow(
      new UnauthorizedException('Usuário desativado.'),
    );
    expect(prisma.sessao.create).not.toHaveBeenCalled();
  });
});
