import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { AuditPermissionGuard } from './audit-permission.guard.js';

function contexto(request: Partial<Record<string, unknown>>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('AuditPermissionGuard', () => {
  const guard = new AuditPermissionGuard();

  it('permite quando o usuario tem audit.read', () => {
    const ctx = contexto({ user: { permissions: ['audit.read'] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia quando a permission nao esta presente', () => {
    const ctx = contexto({ user: { permissions: ['barbershops.read'] } });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('bloqueia quando nao ha usuario no request', () => {
    const ctx = contexto({});
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
