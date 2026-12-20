import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { ProfilePermissionGuard } from './profile-permission.guard.js';

function contexto(request: Partial<Record<string, unknown>>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('ProfilePermissionGuard', () => {
  const guard = new ProfilePermissionGuard();

  it('permite GET com profiles.read', () => {
    const ctx = contexto({
      method: 'GET',
      url: '/profiles',
      route: { path: '/profiles' },
      user: { permissions: ['profiles.read'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('exige profiles.create para POST /profiles', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/profiles',
      route: { path: '/profiles' },
      user: { permissions: ['profiles.create'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('exige profiles.edit para POST /profiles/:id/permissions', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/profiles/abc/permissions',
      route: { path: '/profiles/:id/permissions' },
      user: { permissions: ['profiles.edit'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('exige profiles.edit para DELETE /profiles/:id/permissions/:permissionId', () => {
    const ctx = contexto({
      method: 'DELETE',
      url: '/profiles/abc/permissions/def',
      route: { path: '/profiles/:id/permissions/:permissionId' },
      user: { permissions: ['profiles.edit'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia quando a permission nao esta presente', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/profiles',
      route: { path: '/profiles' },
      user: { permissions: ['profiles.read'] },
    });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
