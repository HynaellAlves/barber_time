import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { AppointmentPermissionGuard } from './appointment-permission.guard.js';

function contexto(request: Partial<Record<string, unknown>>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('AppointmentPermissionGuard', () => {
  const guard = new AppointmentPermissionGuard();

  it('permite com schedule.read', () => {
    const ctx = contexto({ user: { permissions: ['schedule.read'] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite com appointments.read', () => {
    const ctx = contexto({ user: { permissions: ['appointments.read'] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia sem nenhuma das duas permissoes', () => {
    const ctx = contexto({ user: { permissions: ['barbershops.read'] } });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('bloqueia quando nao ha user na request', () => {
    const ctx = contexto({});
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('permite DELETE com appointments.deleteall', () => {
    const ctx = contexto({ method: 'DELETE', user: { permissions: ['appointments.deleteall'] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite DELETE com appointments.deleteown', () => {
    const ctx = contexto({ method: 'DELETE', user: { permissions: ['appointments.deleteown'] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia DELETE sem nenhuma das duas permissoes', () => {
    const ctx = contexto({ method: 'DELETE', user: { permissions: ['schedule.read'] } });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('permite PATCH com appointments.editall', () => {
    const ctx = contexto({ method: 'PATCH', user: { permissions: ['appointments.editall'] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('permite PATCH com appointments.editown', () => {
    const ctx = contexto({ method: 'PATCH', user: { permissions: ['appointments.editown'] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia PATCH sem nenhuma das duas permissoes', () => {
    const ctx = contexto({ method: 'PATCH', user: { permissions: ['schedule.read'] } });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
