import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { UserPermissaoGuard } from './user-permissao.guard.js';

function contexto(request: Partial<Record<string, unknown>>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('UserPermissaoGuard', () => {
  const guard = new UserPermissaoGuard();

  it('permite GET com usuarios.ler', () => {
    const ctx = contexto({
      method: 'GET',
      url: '/users',
      user: { permissoes: ['usuarios.ler'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite POST em /users com usuarios.criar', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/users',
      route: { path: '/users' },
      user: { permissoes: ['usuarios.criar'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('exige usuarios.desativar para POST /users/:id/desativar', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/users/abc/desativar',
      route: { path: '/users/:id/desativar' },
      user: { permissoes: ['usuarios.desativar'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('exige usuarios.desativar para POST /users/:id/reativar', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/users/abc/reativar',
      route: { path: '/users/:id/reativar' },
      user: { permissoes: ['usuarios.desativar'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite PATCH com usuarios.editar', () => {
    const ctx = contexto({
      method: 'PATCH',
      url: '/users/abc',
      user: { permissoes: ['usuarios.editar'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia quando a permissao nao esta presente', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/users',
      route: { path: '/users' },
      user: { permissoes: ['usuarios.ler'] },
    });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
