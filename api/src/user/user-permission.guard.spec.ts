import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { UserPermissionGuard } from './user-permission.guard.js';

function contexto(request: Partial<Record<string, unknown>>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('UserPermissionGuard', () => {
  const guard = new UserPermissionGuard();

  it('permite GET com users.read', () => {
    const ctx = contexto({
      method: 'GET',
      url: '/users',
      user: { permissions: ['users.read'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite POST em /users com users.create', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/users',
      route: { path: '/users' },
      user: { permissions: ['users.create'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('exige users.deactivate para POST /users/:id/deactivate', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/users/abc/deactivate',
      route: { path: '/users/:id/deactivate' },
      user: { permissions: ['users.deactivate'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('exige users.deactivate para POST /users/:id/reactivate', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/users/abc/reactivate',
      route: { path: '/users/:id/reactivate' },
      user: { permissions: ['users.deactivate'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite PATCH com users.edit', () => {
    const ctx = contexto({
      method: 'PATCH',
      url: '/users/abc',
      user: { permissions: ['users.edit'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia quando a permission nao esta presente', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/users',
      route: { path: '/users' },
      user: { permissions: ['users.read'] },
    });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
