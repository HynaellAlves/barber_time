import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { BarbeariaPermissaoGuard } from './barbearia-permissao.guard.js';

function contexto(request: Partial<Record<string, unknown>>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('BarbeariaPermissaoGuard', () => {
  const guard = new BarbeariaPermissaoGuard();

  it.each([
    ['GET', 'barbearias.ler'],
    ['POST', 'barbearias.criar'],
    ['PATCH', 'barbearias.editar'],
    ['DELETE', 'barbearias.excluir'],
  ])('permite %s com %s', (method, permissao) => {
    const ctx = contexto({ method, user: { permissoes: [permissao] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia quando a permissao nao esta presente', () => {
    const ctx = contexto({ method: 'DELETE', user: { permissoes: ['barbearias.ler'] } });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
