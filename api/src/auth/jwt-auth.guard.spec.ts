import { describe, expect, it, vi } from 'vitest';
import { UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function contexto(request: Partial<Record<string, unknown>>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

function criarGuard() {
  const mocks = {
    verifyAsync: vi.fn(),
    sessaoFindUnique: vi.fn(),
    sessaoUpdate: vi.fn().mockResolvedValue({}),
    userFindUnique: vi.fn(),
    perfilFindUnique: vi.fn(),
  };

  const jwtService = { verifyAsync: mocks.verifyAsync } as unknown as JwtService;
  const prisma = {
    sessao: { findUnique: mocks.sessaoFindUnique, update: mocks.sessaoUpdate },
    user: { findUnique: mocks.userFindUnique },
    perfil: { findUnique: mocks.perfilFindUnique },
  } as unknown as PrismaService;

  return { guard: new JwtAuthGuard(jwtService, prisma), mocks };
}

describe('JwtAuthGuard.canActivate', () => {
  it('token inexistente: rejeita sem chamar o jwtService', async () => {
    const { guard, mocks } = criarGuard();
    const ctx = contexto({ headers: {} });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Token não informado.'),
    );
    expect(mocks.verifyAsync).not.toHaveBeenCalled();
  });

  it('token invalido/expirado: rejeita com mensagem generica', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockRejectedValue(new Error('jwt expired'));
    const ctx = contexto({ headers: { authorization: 'Bearer token-x' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Token inválido ou expirado.'),
    );
  });

  it('token valido sem sessao correspondente: rejeita', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessaoFindUnique.mockResolvedValue(null);
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Sessão inválida ou encerrada.'),
    );
    expect(mocks.userFindUnique).not.toHaveBeenCalled();
  });

  it('token com exp além do limite configurado (indício de manipulação): rejeita sem consultar sessao', async () => {
    const { guard, mocks } = criarGuard();
    const iat = Math.floor(Date.now() / 1000);
    mocks.verifyAsync.mockResolvedValue({
      userId: 'user-1',
      role: 'GERENTE',
      iat,
      exp: iat + 999 * 24 * 60 * 60,
    });
    const ctx = contexto({ headers: { authorization: 'Bearer token-adulterado' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Token inválido ou expirado.'),
    );
    expect(mocks.sessaoFindUnique).not.toHaveBeenCalled();
  });

  it('token valido com sessao encerrada (deletedAt): rejeita', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessaoFindUnique.mockResolvedValue({ deletedAt: new Date(), expiresAt: new Date(Date.now() + 86400000) });
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Sessão inválida ou encerrada.'),
    );
    expect(mocks.userFindUnique).not.toHaveBeenCalled();
  });

  it('token valido, sessao com expiresAt vencido: rejeita e encerra a sessao', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessaoFindUnique.mockResolvedValue({
      deletedAt: null,
      expiresAt: new Date(Date.now() - 1000),
    });
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Sessão expirada.'),
    );
    expect(mocks.sessaoUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { token: 'token-valido' },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      }),
    );
    expect(mocks.userFindUnique).not.toHaveBeenCalled();
  });

  it('token valido, sessao ativa, usuario desativado: rejeita e encerra a sessao', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessaoFindUnique.mockResolvedValue({ deletedAt: null, expiresAt: new Date(Date.now() + 86400000) });
    mocks.userFindUnique.mockResolvedValue({ desactiveAt: new Date() });
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Usuário desativado.'),
    );
    expect(mocks.sessaoUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { token: 'token-valido' },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      }),
    );
  });

  it('token valido, sessao ativa, usuario ativo: permite e popula request.user/token', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessaoFindUnique.mockResolvedValue({ deletedAt: null, expiresAt: new Date(Date.now() + 86400000) });
    mocks.userFindUnique.mockResolvedValue({ desactiveAt: null });
    mocks.perfilFindUnique.mockResolvedValue({
      desactiveAt: null,
      permissoes: [{ permissao: { chave: 'barbearias.ler' } }],
    });
    const request: Record<string, unknown> = {
      headers: { authorization: 'Bearer token-valido' },
    };
    const ctx = contexto(request);

    const resultado = await guard.canActivate(ctx);

    expect(resultado).toBe(true);
    expect(request.user).toEqual({
      userId: 'user-1',
      role: 'GERENTE',
      permissoes: ['barbearias.ler'],
    });
    expect(request.token).toBe('token-valido');
  });
});
