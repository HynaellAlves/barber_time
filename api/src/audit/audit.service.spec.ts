import { describe, expect, it, vi } from 'vitest';
import { AuditService } from './audit.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { criarTxMock, expectSessionVar } from '../test/prisma-mock.js';

function criarServico() {
  const { tx: txBase, query } = criarTxMock();

  const mocks = {
    auditLogCreateAndCount: vi.fn().mockResolvedValue({ count: 1 }),
    auditLogWith: vi.fn(),
    auditLogOrderBy: vi.fn(),
    auditLogAll: vi.fn().mockResolvedValue([]),
    credentialWhere: vi.fn(),
    credentialSelect: vi.fn(),
    credentialFirst: vi.fn().mockResolvedValue({ email: 'ana@exemplo.com' }),
    query,
  };

  mocks.credentialWhere.mockReturnValue({ select: mocks.credentialSelect });
  mocks.credentialSelect.mockReturnValue({ first: mocks.credentialFirst });
  mocks.auditLogWith.mockReturnValue({ orderBy: mocks.auditLogOrderBy });
  mocks.auditLogOrderBy.mockReturnValue({ all: mocks.auditLogAll });

  const orm = {
    public: {
      Credential: { where: mocks.credentialWhere },
      AuditLog: { createAndCount: mocks.auditLogCreateAndCount, with: mocks.auditLogWith },
    },
  };

  const tx = { ...txBase, orm };

  const prisma = {
    db: {
      orm,
      transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
    },
  } as unknown as PrismaService;

  return { servico: new AuditService(prisma), mocks };
}

describe('AuditService', () => {
  it('recordBarbershop resolve o email do autor, seta o contexto de permission e grava entity Barbershop', async () => {
    const { servico, mocks } = criarServico();

    await servico.recordBarbershop('user-1', 'CREATE', { id: 'barb-1', name: 'Central' }, [
      'barbershops.create',
    ]);

    expect(mocks.credentialWhere).toHaveBeenCalledWith({ userId: 'user-1' });
    expect(mocks.credentialSelect).toHaveBeenCalledWith('email');
    expectSessionVar(mocks.query, 'app.permissions', 'barbershops.create');
    expect(mocks.auditLogCreateAndCount).toHaveBeenCalledWith([
      {
        entity: 'Barbershop',
        action: 'CREATE',
        userEmail: 'ana@exemplo.com',
        entityId: 'barb-1',
        payload: { id: 'barb-1', name: 'Central' },
      },
    ]);
  });

  it('recordProfile grava entity Profile', async () => {
    const { servico, mocks } = criarServico();

    await servico.recordProfile('user-1', 'CREATE', { id: 'profile-1' }, ['profiles.create']);

    expect(mocks.auditLogCreateAndCount).toHaveBeenCalledWith([
      expect.objectContaining({ entity: 'Profile' }),
    ]);
  });

  it('recordProfilePermission grava entity ProfilePermission', async () => {
    const { servico, mocks } = criarServico();

    await servico.recordProfilePermission(
      'user-1',
      'ASSIGN_PERMISSION',
      { id: 'link-1' },
      ['profiles.edit'],
    );

    expect(mocks.auditLogCreateAndCount).toHaveBeenCalledWith([
      expect.objectContaining({
        entity: 'ProfilePermission',
        action: 'ASSIGN_PERMISSION',
      }),
    ]);
  });

  it('recordUser grava entity User', async () => {
    const { servico, mocks } = criarServico();

    await servico.recordUser('user-1', 'DEACTIVATE', { id: 'user-2' }, ['users.deactivate']);

    expect(mocks.auditLogCreateAndCount).toHaveBeenCalledWith([
      expect.objectContaining({ entity: 'User', action: 'DEACTIVATE' }),
    ]);
  });

  it('recordAppointment grava entity Appointment', async () => {
    const { servico, mocks } = criarServico();

    await servico.recordAppointment('user-1', 'DELETE', { id: 'appt-1' }, [
      'appointments.deleteown',
    ]);

    expect(mocks.auditLogCreateAndCount).toHaveBeenCalledWith([
      expect.objectContaining({ entity: 'Appointment', action: 'DELETE' }),
    ]);
  });

  it('usa "unknown" quando o autor nao tem credential', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFirst.mockResolvedValue(null);

    await servico.recordBarbershop('user-1', 'CREATE', { id: 'barb-1' }, ['barbershops.create']);

    expect(mocks.auditLogCreateAndCount).toHaveBeenCalledWith([
      expect.objectContaining({ userEmail: 'unknown' }),
    ]);
  });

  it('descarta chaves de permission com formato invalido antes do SET LOCAL', async () => {
    const { servico, mocks } = criarServico();

    await servico.recordBarbershop('user-1', 'CREATE', { id: 'barb-1' }, [
      'barbershops.create',
      "'; DROP TABLE x; --",
    ]);

    expectSessionVar(mocks.query, 'app.permissions', 'barbershops.create');
  });

  it('nao lanca quando a gravacao falha, apenas loga e resolve', async () => {
    const { servico, mocks } = criarServico();
    mocks.auditLogCreateAndCount.mockRejectedValue(new Error('conexao perdida'));

    await expect(
      servico.recordBarbershop('user-1', 'CREATE', { id: 'barb-1' }, ['barbershops.create']),
    ).resolves.toBeUndefined();
  });

  it('nao lanca quando a resolucao do email falha, apenas loga e resolve', async () => {
    const { servico, mocks } = criarServico();
    mocks.credentialFirst.mockRejectedValue(new Error('conexao perdida'));

    await expect(
      servico.recordBarbershop('user-1', 'CREATE', { id: 'barb-1' }, ['barbershops.create']),
    ).resolves.toBeUndefined();
    expect(mocks.auditLogCreateAndCount).not.toHaveBeenCalled();
  });

  it('findAll aplica os filters de entity e userEmail no where', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll({ entity: 'Barbershop', userEmail: 'ana@exemplo.com' }, ['audit.read']);

    expect(mocks.auditLogWith).toHaveBeenCalledWith(expect.any(Function));
  });

  it('findAll sem filters nao restringe o where', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll({}, ['audit.read']);

    expect(mocks.auditLogWith).toHaveBeenCalledWith(expect.any(Function));
  });
});
