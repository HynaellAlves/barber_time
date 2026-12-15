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
  const jwtService = { verifyAsync: vi.fn() } as unknown as JwtService;
  const prisma = {
    sessao: { findUnique: vi.fn(), update: vi.fn().mockResolvedValue({}) },
    user: { findUnique: vi.fn() },
    perfil: { findUnique: vi.fn() },
  } as unknown as PrismaService;

  return { guard: new JwtAuthGuard(jwtService, prisma), jwtService, prisma };
}

describe('JwtAuthGuard.canActivate', () => {
  it('token inexistente: rejeita sem chamar o jwtService', async () => {
    const { guard, jwtService } = criarGuard();
    const ctx = contexto({ headers: {} });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Token não informado.'),
    );
    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
  });

  it('token invalido/expirado: rejeita com mensagem generica', async () => {
    const { guard, jwtService } = criarGuard();
    vi.mocked(jwtService.verifyAsync).mockRejectedValue(new Error('jwt expired'));
    const ctx = contexto({ headers: { authorization: 'Bearer token-x' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Token inválido ou expirado.'),
    );
  });

  it('token valido sem sessao correspondente: rejeita', async () => {
    const { guard, jwtService, prisma } = criarGuard();
    vi.mocked(jwtService.verifyAsync).mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    vi.mocked(prisma.sessao.findUnique).mockResolvedValue(null);
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Sessão inválida ou encerrada.'),
    );
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('token valido com sessao encerrada (deletedAt): rejeita', async () => {
    const { guard, jwtService, prisma } = criarGuard();
    vi.mocked(jwtService.verifyAsync).mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    vi.mocked(prisma.sessao.findUnique).mockResolvedValue({ deletedAt: new Date() } as never);
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Sessão inválida ou encerrada.'),
    );
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('token valido, sessao ativa, usuario desativado: rejeita e encerra a sessao', async () => {
    const { guard, jwtService, prisma } = criarGuard();
    vi.mocked(jwtService.verifyAsync).mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    vi.mocked(prisma.sessao.findUnique).mockResolvedValue({ deletedAt: null } as never);
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ desactiveAt: new Date() } as never);
    const ctx = contexto({ headers: { authorization: 'Bearer token-valido' } });

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      new UnauthorizedException('Usuário desativado.'),
    );
    expect(prisma.sessao.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { token: 'token-valido' },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      }),
    );
  });

  it('token valido, sessao ativa, usuario ativo: permite e popula request.user/token', async () => {
    const { guard, jwtService, prisma } = criarGuard();
    vi.mocked(jwtService.verifyAsync).mockResolvedValue({ userId: 'user-1', role: 'GERENTE' });
    vi.mocked(prisma.sessao.findUnique).mockResolvedValue({ deletedAt: null } as never);
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ desactiveAt: null } as never);
    vi.mocked(prisma.perfil.findUnique).mockResolvedValue({
      desactiveAt: null,
      permissoes: [{ permissao: { chave: 'barbearias.ler' } }],
    } as never);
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
