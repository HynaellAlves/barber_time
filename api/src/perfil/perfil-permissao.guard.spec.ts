import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { PerfilPermissaoGuard } from './perfil-permissao.guard.js';

function contexto(request: Partial<Record<string, unknown>>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('PerfilPermissaoGuard', () => {
  const guard = new PerfilPermissaoGuard();

  it('permite GET com perfis.ler', () => {
    const ctx = contexto({
      method: 'GET',
      url: '/perfis',
      route: { path: '/perfis' },
      user: { permissoes: ['perfis.ler'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('exige perfis.criar para POST /perfis', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/perfis',
      route: { path: '/perfis' },
      user: { permissoes: ['perfis.criar'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('exige perfis.editar para POST /perfis/:id/permissoes', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/perfis/abc/permissoes',
      route: { path: '/perfis/:id/permissoes' },
      user: { permissoes: ['perfis.editar'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('exige perfis.editar para DELETE /perfis/:id/permissoes/:permissaoId', () => {
    const ctx = contexto({
      method: 'DELETE',
      url: '/perfis/abc/permissoes/def',
      route: { path: '/perfis/:id/permissoes/:permissaoId' },
      user: { permissoes: ['perfis.editar'] },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('bloqueia quando a permissao nao esta presente', () => {
    const ctx = contexto({
      method: 'POST',
      url: '/perfis',
      route: { path: '/perfis' },
      user: { permissoes: ['perfis.ler'] },
    });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
