import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { AuditoriaPermissaoGuard } from './auditoria-permissao.guard.js';

function contexto(request: Partial<Record<string, unknown>>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('AuditoriaPermissaoGuard', () => {
  const guard = new AuditoriaPermissaoGuard();

  it('permite quando o usuario tem auditoria.ler', () => {
    const ctx = contexto({ user: { permissoes: ['auditoria.ler'] } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia quando a permissao nao esta presente', () => {
    const ctx = contexto({ user: { permissoes: ['barbearias.ler'] } });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('bloqueia quando nao ha usuario no request', () => {
    const ctx = contexto({});
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
