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
    sessionFirst: vi.fn(),
    sessionUpdateFirst: vi.fn().mockResolvedValue({}),
    userFirst: vi.fn(),
    userSelect: vi.fn(),
    profileFirst: vi.fn(),
    profileInclude: vi.fn(),
  };

  mocks.userSelect.mockReturnValue({ first: mocks.userFirst });
  mocks.profileInclude.mockReturnValue({ first: mocks.profileFirst });

  const jwtService = { verifyAsync: mocks.verifyAsync } as unknown as JwtService;
  const prisma = {
    db: {
      orm: {
        public: {
          Session: {
            where: vi.fn().mockReturnValue({
              first: mocks.sessionFirst,
              updateFirst: mocks.sessionUpdateFirst,
            }),
          },
          User: {
            where: vi.fn().mockReturnValue({ select: mocks.userSelect }),
          },
          Profile: {
            where: vi.fn().mockReturnValue({ include: mocks.profileInclude }),
          },
        },
      },
    },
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
    mocks.sessionFirst.mockResolvedValue(null);
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Sessão inválida ou encerrada.'),
    );
    expect(mocks.userFirst).not.toHaveBeenCalled();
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
    expect(mocks.sessionFirst).not.toHaveBeenCalled();
  });

  it('token valido com session encerrada (deletedAt): rejeita', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessionFirst.mockResolvedValue({ deletedAt: new Date(), expiresAt: new Date(Date.now() + 86400000) });
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Sessão inválida ou encerrada.'),
    );
    expect(mocks.userFirst).not.toHaveBeenCalled();
  });

  it('token valido, session com expiresAt vencido: rejeita e encerra a session', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessionFirst.mockResolvedValue({
      deletedAt: null,
      expiresAt: new Date(Date.now() - 1000),
    });
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Sessão expirada.'),
    );
    expect(mocks.sessionUpdateFirst).toHaveBeenCalledWith(
      expect.objectContaining({ deletedAt: expect.any(Date) }),
    );
    expect(mocks.userFirst).not.toHaveBeenCalled();
  });

  it('token valido, session ativa, usuario desativado: rejeita e encerra a session', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessionFirst.mockResolvedValue({ deletedAt: null, expiresAt: new Date(Date.now() + 86400000) });
    mocks.userFirst.mockResolvedValue({ deactivatedAt: new Date() });
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Usuário desativado.'),
    );
    expect(mocks.sessionUpdateFirst).toHaveBeenCalledWith(
      expect.objectContaining({ deletedAt: expect.any(Date) }),
    );
  });

  it('token valido, session ativa, usuario ativo: permite e popula request.user/token', async () => {
    const { guard, mocks } = criarGuard();
    mocks.verifyAsync.mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    mocks.sessionFirst.mockResolvedValue({ deletedAt: null, expiresAt: new Date(Date.now() + 86400000) });
    mocks.userFirst.mockResolvedValue({ deactivatedAt: null });
    mocks.profileFirst.mockResolvedValue({
      deactivatedAt: null,
      profilePermissions: [{ permission: { key: 'barbershops.read' } }],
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
