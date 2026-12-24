import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { WorkSchedulePermissionGuard } from './work-schedule-permission.guard.js';

function contexto(request: Partial<Record<string, unknown>>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('WorkSchedulePermissionGuard', () => {
  const guard = new WorkSchedulePermissionGuard();

  it('permite GET com schedules.readall', () => {
    const ctx = contexto({ method: 'GET', user: { permissions: ['schedules.readall'] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite GET com schedules.readown', () => {
    const ctx = contexto({ method: 'GET', user: { permissions: ['schedules.readown'] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite PATCH com schedules.editall', () => {
    const ctx = contexto({ method: 'PATCH', user: { permissions: ['schedules.editall'] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite PATCH com schedules.editown', () => {
    const ctx = contexto({ method: 'PATCH', user: { permissions: ['schedules.editown'] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia quando nenhuma das duas permissoes esta presente', () => {
    const ctx = contexto({ method: 'PATCH', user: { permissions: ['schedules.readall'] } });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('bloqueia quando nao ha usuario na requisicao', () => {
    const ctx = contexto({ method: 'GET' });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
