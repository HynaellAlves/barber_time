import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { ServicePermissionGuard } from './service-permission.guard.js';

function contexto(request: Partial<Record<string, unknown>>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('ServicePermissionGuard', () => {
  const guard = new ServicePermissionGuard();

  it('permite GET com services.readall', () => {
    const ctx = contexto({
      method: 'GET',
      url: '/services',
      user: { permissions: ['services.readall'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite GET com services.readown', () => {
    const ctx = contexto({
      method: 'GET',
      url: '/services',
      user: { permissions: ['services.readown'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite POST em /services com services.createown', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/services',
      route: { path: '/services' },
      user: { permissions: ['services.createown'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite PATCH com services.editall', () => {
    const ctx = contexto({
      method: 'PATCH',
      url: '/services/abc',
      user: { permissions: ['services.editall'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite PATCH /services/:id/status com services.editown (cai na regra generica de edit)', () => {
    const ctx = contexto({
      method: 'PATCH',
      url: '/services/abc/status',
      route: { path: '/services/:id/status' },
      user: { permissions: ['services.editown'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite DELETE com services.deleteall', () => {
    const ctx = contexto({
      method: 'DELETE',
      url: '/services/abc',
      route: { path: '/services/:id' },
      user: { permissions: ['services.deleteall'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite DELETE com services.deleteown', () => {
    const ctx = contexto({
      method: 'DELETE',
      url: '/services/abc',
      route: { path: '/services/:id' },
      user: { permissions: ['services.deleteown'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia DELETE sem services.deleteall/deleteown', () => {
    const ctx = contexto({
      method: 'DELETE',
      url: '/services/abc',
      route: { path: '/services/:id' },
      user: { permissions: ['services.editall'] },
    });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('bloqueia quando nenhuma das duas permissoes esta presente', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/services',
      route: { path: '/services' },
      user: { permissions: ['services.readall'] },
    });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('bloqueia quando nao ha usuario na requisicao', () => {
    const ctx = contexto({ method: 'GET', url: '/services' });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
