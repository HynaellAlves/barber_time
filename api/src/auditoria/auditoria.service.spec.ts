import { describe, expect, it, vi } from 'vitest';
import { AuditoriaService } from './auditoria.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarServico() {
  const mocks = {
    auditoriaLogCreate: vi.fn().mockResolvedValue({}),
    auditoriaLogFindMany: vi.fn().mockResolvedValue([]),
    credencialFindUnique: vi.fn().mockResolvedValue({ email: 'ana@exemplo.com' }),
    executeRawUnsafe: vi.fn().mockResolvedValue(undefined),
  };

  const tx = {
    auditoriaLog: {
      create: mocks.auditoriaLogCreate,
      findMany: mocks.auditoriaLogFindMany,
    },
    $executeRawUnsafe: mocks.executeRawUnsafe,
  };

  const prisma = {
    credencial: { findUnique: mocks.credencialFindUnique },
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { servico: new AuditoriaService(prisma), mocks };
}

describe('AuditoriaService', () => {
  it('registrarBarbearia resolve o email do autor, seta o contexto de permissao e grava entidade Barbearia', async () => {
    const { servico, mocks } = criarServico();

    await servico.registrarBarbearia('user-1', 'CRIAR', { id: 'barb-1', nome: 'Central' }, [
      'barbearias.criar',
    ]);

    expect(mocks.credencialFindUnique).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      select: { email: true },
    });
    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissoes = 'barbearias.criar'");
    expect(mocks.auditoriaLogCreate).toHaveBeenCalledWith({
      data: {
        entidade: 'Barbearia',
        acao: 'CRIAR',
        userEmail: 'ana@exemplo.com',
        entidadeId: 'barb-1',
        payload: { id: 'barb-1', nome: 'Central' },
      },
    });
  });

  it('registrarPerfil grava entidade Perfil', async () => {
    const { servico, mocks } = criarServico();

    await servico.registrarPerfil('user-1', 'CRIAR', { id: 'perfil-1' }, ['perfis.criar']);

    expect(mocks.auditoriaLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ entidade: 'Perfil' }) }),
    );
  });

  it('registrarPerfilPermissao grava entidade PerfilPermissao', async () => {
    const { servico, mocks } = criarServico();

    await servico.registrarPerfilPermissao(
      'user-1',
      'ATRIBUIR_PERMISSAO',
      { id: 'vinculo-1' },
      ['perfis.editar'],
    );

    expect(mocks.auditoriaLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          entidade: 'PerfilPermissao',
          acao: 'ATRIBUIR_PERMISSAO',
        }),
      }),
    );
  });

  it('registrarUsuario grava entidade User', async () => {
    const { servico, mocks } = criarServico();

    await servico.registrarUsuario('user-1', 'DESATIVAR', { id: 'user-2' }, ['usuarios.desativar']);

    expect(mocks.auditoriaLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ entidade: 'User', acao: 'DESATIVAR' }),
      }),
    );
  });

  it('usa "desconhecido" quando o autor nao tem credencial', async () => {
    const { servico, mocks } = criarServico();
    mocks.credencialFindUnique.mockResolvedValue(null);

    await servico.registrarBarbearia('user-1', 'CRIAR', { id: 'barb-1' }, ['barbearias.criar']);

    expect(mocks.auditoriaLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ userEmail: 'desconhecido' }) }),
    );
  });

  it('descarta chaves de permissao com formato invalido antes do SET LOCAL', async () => {
    const { servico, mocks } = criarServico();

    await servico.registrarBarbearia('user-1', 'CRIAR', { id: 'barb-1' }, [
      'barbearias.criar',
      "'; DROP TABLE x; --",
    ]);

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissoes = 'barbearias.criar'");
  });

  it('nao lanca quando a gravacao falha, apenas loga e resolve', async () => {
    const { servico, mocks } = criarServico();
    mocks.auditoriaLogCreate.mockRejectedValue(new Error('conexao perdida'));

    await expect(
      servico.registrarBarbearia('user-1', 'CRIAR', { id: 'barb-1' }, ['barbearias.criar']),
    ).resolves.toBeUndefined();
  });

  it('nao lanca quando a resolucao do email falha, apenas loga e resolve', async () => {
    const { servico, mocks } = criarServico();
    mocks.credencialFindUnique.mockRejectedValue(new Error('conexao perdida'));

    await expect(
      servico.registrarBarbearia('user-1', 'CRIAR', { id: 'barb-1' }, ['barbearias.criar']),
    ).resolves.toBeUndefined();
    expect(mocks.auditoriaLogCreate).not.toHaveBeenCalled();
  });

  it('findAll aplica os filtros de entidade e userEmail no where', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll({ entidade: 'Barbearia', userEmail: 'ana@exemplo.com' }, ['auditoria.ler']);

    expect(mocks.auditoriaLogFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { entidade: 'Barbearia', userEmail: 'ana@exemplo.com' },
      }),
    );
  });

  it('findAll sem filtros nao restringe o where', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll({}, ['auditoria.ler']);

    expect(mocks.auditoriaLogFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {} }),
    );
  });
});
