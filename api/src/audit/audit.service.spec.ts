import { describe, expect, it, vi } from 'vitest';
import { AuditService } from './audit.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function criarServico() {
  const mocks = {
    auditoriaLogCreateMany: vi.fn().mockResolvedValue({ count: 1 }),
    auditoriaLogFindMany: vi.fn().mockResolvedValue([]),
    credentialFindUnique: vi.fn().mockResolvedValue({ email: 'ana@exemplo.com' }),
    executeRawUnsafe: vi.fn().mockResolvedValue(undefined),
  };

  const tx = {
    auditLog: {
      createMany: mocks.auditoriaLogCreateMany,
      findMany: mocks.auditoriaLogFindMany,
    },
    $executeRawUnsafe: mocks.executeRawUnsafe,
  };

  const prisma = {
    credential: { findUnique: mocks.credentialFindUnique },
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  return { servico: new AuditService(prisma), mocks };
}

describe('AuditService', () => {
  it('recordBarbershop resolve o email do autor, seta o contexto de permission e grava entity Barbershop', async () => {
    const { servico, mocks } = criarServico();

    await servico.recordBarbershop('user-1', 'CREATE', { id: 'barb-1', name: 'Central' }, [
      'barbershops.create',
    ]);

    expect(mocks.credentialFindUnique).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      select: { email: true },
    });
    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'barbershops.create'");
    expect(mocks.auditoriaLogCreateMany).toHaveBeenCalledWith({
      data: [
        {
          entity: 'Barbershop',
          action: 'CREATE',
          userEmail: 'ana@exemplo.com',
          entityId: 'barb-1',
          payload: { id: 'barb-1', name: 'Central' },
        },
      ],
    });
  });

  it('recordProfile grava entity Profile', async () => {
    const { servico, mocks } = criarServico();

    await servico.recordProfile('user-1', 'CREATE', { id: 'profile-1' }, ['profiles.create']);

    expect(mocks.auditoriaLogCreateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: [expect.objectContaining({ entity: 'Profile' })] }),
    );
  });

  it('recordProfilePermission grava entity ProfilePermission', async () => {
    const { servico, mocks } = criarServico();

    await servico.recordProfilePermission(
      'user-1',
      'ASSIGN_PERMISSION',
      { id: 'link-1' },
      ['profiles.edit'],
    );

    expect(mocks.auditoriaLogCreateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          expect.objectContaining({
            entity: 'ProfilePermission',
            action: 'ASSIGN_PERMISSION',
          }),
        ],
      }),
    );
  });

  it('recordUser grava entity User', async () => {
    const { servico, mocks } = criarServico();

    await servico.recordUser('user-1', 'DEACTIVATE', { id: 'user-2' }, ['users.deactivate']);

    expect(mocks.auditoriaLogCreateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [expect.objectContaining({ entity: 'User', action: 'DEACTIVATE' })],
      }),
    );
  });

  it('usa "unknown" quando o autor nao tem credential', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFindUnique.mockResolvedValue(null);

    await servico.recordBarbershop('user-1', 'CREATE', { id: 'barb-1' }, ['barbershops.create']);

    expect(mocks.auditoriaLogCreateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: [expect.objectContaining({ userEmail: 'unknown' })] }),
    );
  });

  it('descarta chaves de permission com formato invalido antes do SET LOCAL', async () => {
    const { servico, mocks } = criarServico();

    await servico.recordBarbershop('user-1', 'CREATE', { id: 'barb-1' }, [
      'barbershops.create',
      "'; DROP TABLE x; --",
    ]);

    expect(mocks.executeRawUnsafe).toHaveBeenCalledWith("SET LOCAL app.permissions = 'barbershops.create'");
  });

  it('nao lanca quando a gravacao falha, apenas loga e resolve', async () => {
    const { servico, mocks } = criarServico();
    mocks.auditoriaLogCreateMany.mockRejectedValue(new Error('conexao perdida'));

    await expect(
      servico.recordBarbershop('user-1', 'CREATE', { id: 'barb-1' }, ['barbershops.create']),
    ).resolves.toBeUndefined();
  });

  it('nao lanca quando a resolucao do email falha, apenas loga e resolve', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFindUnique.mockRejectedValue(new Error('conexao perdida'));

    await expect(
      servico.recordBarbershop('user-1', 'CREATE', { id: 'barb-1' }, ['barbershops.create']),
    ).resolves.toBeUndefined();
    expect(mocks.auditoriaLogCreateMany).not.toHaveBeenCalled();
  });

  it('findAll aplica os filters de entity e userEmail no where', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll({ entity: 'Barbershop', userEmail: 'ana@exemplo.com' }, ['audit.read']);

    expect(mocks.auditoriaLogFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { entity: 'Barbershop', userEmail: 'ana@exemplo.com' },
      }),
    );
  });

  it('findAll sem filters nao restringe o where', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll({}, ['audit.read']);

    expect(mocks.auditoriaLogFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {} }),
    );
  });
});
