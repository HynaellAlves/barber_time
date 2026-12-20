import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { BarbershopPermissionGuard } from './barbershop-permission.guard.js';

function contexto(request: Partial<Record<string, unknown>>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('BarbershopPermissionGuard', () => {
  const guard = new BarbershopPermissionGuard();

  it.each([
    ['GET', 'barbershops.read'],
    ['POST', 'barbershops.create'],
    ['PATCH', 'barbershops.edit'],
    ['DELETE', 'barbershops.delete'],
  ])('permite %s com %s', (method, permission) => {
    const ctx = contexto({ method, user: { permissions: [permission] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia quando a permission nao esta presente', () => {
    const ctx = contexto({ method: 'DELETE', user: { permissions: ['barbershops.read'] } });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
