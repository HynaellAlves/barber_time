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
    sessionFindUnique: vi.fn(),
    sessionUpdate: vi.fn().mockResolvedValue({}),
    userFindUnique: vi.fn(),
    profileFindUnique: vi.fn(),
  };

  const jwtService = { verifyAsync: mocks.verifyAsync } as unknown as JwtService;
  const prisma = {
    session: { findUnique: mocks.sessionFindUnique, update: mocks.sessionUpdate },
    user: { findUnique: mocks.userFindUnique },
    profile: { findUnique: mocks.profileFindUnique },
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

  it('token valido sem session correspondente: rejeita', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessionFindUnique.mockResolvedValue(null);
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Sessão inválida ou encerrada.'),
    );
    expect(mocks.userFindUnique).not.toHaveBeenCalled();
  });

  it('token com exp além do limite configurado (indício de manipulação): rejeita sem consultar session', async () => {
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
    expect(mocks.sessionFindUnique).not.toHaveBeenCalled();
  });

  it('token valido com session encerrada (deletedAt): rejeita', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessionFindUnique.mockResolvedValue({ deletedAt: new Date(), expiresAt: new Date(Date.now() + 86400000) });
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Sessão inválida ou encerrada.'),
    );
    expect(mocks.userFindUnique).not.toHaveBeenCalled();
  });

  it('token valido, session com expiresAt vencido: rejeita e encerra a session', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessionFindUnique.mockResolvedValue({
      deletedAt: null,
      expiresAt: new Date(Date.now() - 1000),
    });
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Sessão expirada.'),
    );
    expect(mocks.sessionUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { token: 'token-valido' },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      }),
    );
    expect(mocks.userFindUnique).not.toHaveBeenCalled();
  });

  it('token valido, session ativa, usuario desativado: rejeita e encerra a session', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessionFindUnique.mockResolvedValue({ deletedAt: null, expiresAt: new Date(Date.now() + 86400000) });
    mocks.userFindUnique.mockResolvedValue({ deactivatedAt: new Date() });
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Usuário desativado.'),
    );
    expect(mocks.sessionUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { token: 'token-valido' },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      }),
    );
  });

  it('token valido, session ativa, usuario ativo: permite e popula request.user/token', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessionFindUnique.mockResolvedValue({ deletedAt: null, expiresAt: new Date(Date.now() + 86400000) });
    mocks.userFindUnique.mockResolvedValue({ deactivatedAt: null });
    mocks.profileFindUnique.mockResolvedValue({
      deactivatedAt: null,
      permissions: [{ permission: { key: 'barbershops.read' } }],
    });
    const request: Record<string, unknown> = {
      headers: { authorization: 'Bearer token-valido' },
    };
    const ctx = contexto(request);

    const result = await guard.canActivate(ctx);

    expect(result).toBe(true);
    expect(request.user).toEqual({
      userId: 'user-1',
      role: 'GERENTE',
      permissions: ['barbershops.read'],
    });
    expect(request.token).toBe('token-valido');
  });
});
