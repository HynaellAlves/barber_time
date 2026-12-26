import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppointmentService } from './appointment.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { criarTxMock, expectSessionVar } from '../test/prisma-mock.js';

function criarServico() {
  const { tx: txBase, query } = criarTxMock();

  const mocks = {
    barbershopFirst: vi.fn().mockResolvedValue({ id: 'barb-1' }),
    userFirst: vi.fn().mockResolvedValue({ id: 'barber-1', role: 'BARBER' }),
    barbershopUserWhere: vi.fn(),
    barbershopUserFirst: vi.fn().mockResolvedValue({ id: 'link-1' }),
    serviceWhere1: vi.fn(),
    serviceWhere2: vi.fn(),
    serviceAll: vi.fn().mockResolvedValue([
      { id: 'servico-1', name: 'Corte', durationMinutes: 30, price: 30 },
      { id: 'servico-2', name: 'Barba', durationMinutes: 20, price: 50 },
    ]),
    appointmentCreate: vi.fn().mockResolvedValue({ id: 'appt-1', lookupCode: 'ABCDEF' }),
    appointmentServiceCreateAndCount: vi.fn().mockResolvedValue({ count: 2 }),
    appointmentWhereLookup: vi.fn(),
    appointmentSelect: vi.fn(),
    appointmentOverlapSelect: vi.fn(),
    appointmentOverlapAll: vi.fn().mockResolvedValue([]),
    appointmentIncludeBarbershop: vi.fn(),
    appointmentIncludeBarber: vi.fn(),
    appointmentIncludeServices: vi.fn(),
    appointmentIncludeBarberForAll: vi.fn(),
    appointmentFirst: vi.fn().mockResolvedValue({ id: 'appt-1' }),
    appointmentOrderBy: vi.fn(),
    appointmentAll: vi.fn().mockResolvedValue([]),
    appointmentWhereDelete: vi.fn(),
    appointmentDeleteFirst: vi.fn().mockResolvedValue({ id: 'appt-1' }),
    appointmentSelectById: vi.fn(),
    appointmentSelectByIdFirst: vi.fn().mockResolvedValue({ barberId: 'barber-1' }),
    appointmentUpdateFirst: vi.fn().mockResolvedValue({ id: 'appt-1', barberId: 'barber-1' }),
    query,
  };

  mocks.barbershopUserWhere.mockReturnValue({ first: mocks.barbershopUserFirst });
  mocks.serviceWhere1.mockReturnValue({ where: mocks.serviceWhere2 });
  mocks.serviceWhere2.mockReturnValue({ all: mocks.serviceAll });

  mocks.appointmentWhereLookup.mockImplementation((arg: unknown) => {
    if (typeof arg === 'function') {
      // hasOverlap usa (a, { fns }) => ...; findByLookupCode usa (a) => ...
      if ((arg as (...args: unknown[]) => unknown).length >= 2) {
        return { select: mocks.appointmentOverlapSelect };
      }
      return { select: mocks.appointmentSelect };
    }
    return {
      deleteFirst: mocks.appointmentDeleteFirst,
      orderBy: mocks.appointmentOrderBy,
      updateFirst: mocks.appointmentUpdateFirst,
      select: mocks.appointmentSelectById,
    };
  });
  mocks.appointmentSelectById.mockReturnValue({ first: mocks.appointmentSelectByIdFirst });
  mocks.appointmentOverlapSelect.mockReturnValue({ all: mocks.appointmentOverlapAll });
  mocks.appointmentSelect.mockReturnValue({ include: mocks.appointmentIncludeBarbershop });
  mocks.appointmentIncludeBarbershop.mockReturnValue({ include: mocks.appointmentIncludeBarber });
  mocks.appointmentIncludeBarber.mockReturnValue({ include: mocks.appointmentIncludeServices });
  mocks.appointmentIncludeServices.mockReturnValue({ first: mocks.appointmentFirst });
  mocks.appointmentOrderBy.mockReturnValue({ include: mocks.appointmentIncludeBarberForAll });
  mocks.appointmentIncludeBarberForAll.mockReturnValue({ all: mocks.appointmentAll });

  const orm = {
    public: {
      Barbershop: { first: mocks.barbershopFirst },
      User: { first: mocks.userFirst },
      BarbershopUser: { where: mocks.barbershopUserWhere },
      Service: { where: mocks.serviceWhere1 },
      Appointment: {
        create: mocks.appointmentCreate,
        where: mocks.appointmentWhereLookup,
        orderBy: mocks.appointmentOrderBy,
      },
      AppointmentService: { createAndCount: mocks.appointmentServiceCreateAndCount },
    },
  };

  const tx = { ...txBase, orm };

  const prisma = {
    db: {
      orm,
      transaction: vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx)),
    },
  } as unknown as PrismaService;

  return { servico: new AppointmentService(prisma), mocks };
}

const DADOS_VALIDOS = {
  barbershopId: 'barb-1',
  barberId: 'barber-1',
  startAt: '2026-12-21T10:00:00.000Z',
  endAt: '2026-12-21T10:50:00.000Z',
  clientName: 'Cliente Teste',
  clientPhone: '11999999999',
  clientEmail: 'cliente@teste.com',
  serviceIds: ['servico-1', 'servico-2'],
};

describe('AppointmentService.create', () => {
  beforeEach(() => vi.clearAllMocks());

  it('cria o agendamento quando tudo e valido', async () => {
    const { servico, mocks } = criarServico();

    const result = await servico.create(DADOS_VALIDOS);

    expect(mocks.appointmentCreate).toHaveBeenCalled();
    expect(result).toEqual({ id: 'appt-1', lookupCode: 'ABCDEF' });
  });

  it('valida os serviços dentro de uma transação com app.public_booking', async () => {
    const { servico, mocks } = criarServico();

    await servico.create(DADOS_VALIDOS);

    expect(mocks.query).toHaveBeenCalledWith(
      expect.objectContaining({
        strings: expect.arrayContaining([expect.stringContaining("set_config('app.public_booking', ")]),
        values: ['true'],
      }),
    );
  });

  it('seta app.lookup_code com o mesmo codigo usado no insert', async () => {
    const { servico, mocks } = criarServico();

    await servico.create(DADOS_VALIDOS);

    const chamadaLookupCode = mocks.query.mock.calls.find((call) =>
      (call[0].strings as string[]).some((s) => s.includes("set_config('app.lookup_code', ")),
    );
    const codigoUsado = chamadaLookupCode?.[0].values[0] as string;
    expectSessionVar(mocks.query, 'app.lookup_code', codigoUsado);

    const dadosInsert = mocks.appointmentCreate.mock.calls[0][0];
    expect(dadosInsert.lookupCode).toBe(codigoUsado);
  });

  it('cria as linhas de AppointmentService com o snapshot de nome, duracao e preco de cada servico', async () => {
    const { servico, mocks } = criarServico();

    await servico.create(DADOS_VALIDOS);

    expect(mocks.appointmentServiceCreateAndCount).toHaveBeenCalledWith([
      {
        appointmentId: 'appt-1',
        serviceId: 'servico-1',
        name: 'Corte',
        durationMinutes: 30,
        price: 30,
      },
      {
        appointmentId: 'appt-1',
        serviceId: 'servico-2',
        name: 'Barba',
        durationMinutes: 20,
        price: 50,
      },
    ]);
  });

  it('rejeita quando startAt nao e anterior a endAt', async () => {
    const { servico } = criarServico();

    await expect(
      servico.create({ ...DADOS_VALIDOS, startAt: '2026-12-21T11:00:00.000Z', endAt: '2026-12-21T10:00:00.000Z' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejeita quando serviceIds esta vazio', async () => {
    const { servico } = criarServico();

    await expect(servico.create({ ...DADOS_VALIDOS, serviceIds: [] })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejeita quando um dos serviceIds e invalido para a barbershop', async () => {
    const { servico, mocks } = criarServico();
    mocks.serviceAll.mockResolvedValueOnce([{ id: 'servico-1', price: 30 }]);

    await expect(servico.create(DADOS_VALIDOS)).rejects.toThrow(BadRequestException);
  });

  it('rejeita quando a barbershop nao existe', async () => {
    const { servico, mocks } = criarServico();
    mocks.barbershopFirst.mockResolvedValueOnce(null);

    await expect(servico.create(DADOS_VALIDOS)).rejects.toThrow(BadRequestException);
  });

  it('rejeita quando o barberId nao e um BARBER', async () => {
    const { servico, mocks } = criarServico();
    mocks.userFirst.mockResolvedValueOnce({ id: 'barber-1', role: 'ADMIN' });

    await expect(servico.create(DADOS_VALIDOS)).rejects.toThrow(BadRequestException);
  });

  it('rejeita quando o barbeiro nao pertence a barbershop informada', async () => {
    const { servico, mocks } = criarServico();
    mocks.barbershopUserFirst.mockResolvedValueOnce(null);

    await expect(servico.create(DADOS_VALIDOS)).rejects.toThrow(BadRequestException);
  });

  it('rejeita quando a duracao informada nao bate com a soma dos servicos', async () => {
    const { servico } = criarServico();

    await expect(
      servico.create({ ...DADOS_VALIDOS, endAt: '2026-12-21T10:30:00.000Z' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejeita com ConflictException quando ha sobreposicao de horario para o mesmo barbeiro', async () => {
    const { servico, mocks } = criarServico();
    mocks.appointmentOverlapAll.mockResolvedValueOnce([{ id: 'appt-existente' }]);

    await expect(servico.create(DADOS_VALIDOS)).rejects.toThrow(ConflictException);
  });

  it('aceita quando nao ha sobreposicao de horario', async () => {
    const { servico, mocks } = criarServico();
    mocks.appointmentOverlapAll.mockResolvedValueOnce([]);

    await expect(servico.create(DADOS_VALIDOS)).resolves.toEqual({
      id: 'appt-1',
      lookupCode: 'ABCDEF',
    });
  });
});

describe('AppointmentService.findByLookupCode', () => {
  beforeEach(() => vi.clearAllMocks());

  it('seta app.lookup_code e busca o agendamento', async () => {
    const { servico, mocks } = criarServico();

    await servico.findByLookupCode('ABCDEF');

    expectSessionVar(mocks.query, 'app.lookup_code', 'ABCDEF');
    expect(mocks.appointmentWhereLookup).toHaveBeenCalledWith(expect.any(Function));
  });

  it('nao seleciona dados do cliente no retorno', async () => {
    const { servico, mocks } = criarServico();

    await servico.findByLookupCode('ABCDEF');

    const campos = mocks.appointmentSelect.mock.calls[0];
    expect(campos).not.toContain('clientName');
    expect(campos).not.toContain('clientPhone');
    expect(campos).not.toContain('clientEmail');
  });

  it('seleciona os servicos do agendamento com nome e preco direto do snapshot, sem join', async () => {
    const { servico, mocks } = criarServico();

    await servico.findByLookupCode('ABCDEF');

    expect(mocks.appointmentIncludeServices).toHaveBeenCalledWith(
      'appointmentServices',
      expect.any(Function),
    );

    const callback = mocks.appointmentIncludeServices.mock.calls[0][1] as (
      as: { select: (...args: string[]) => unknown },
    ) => unknown;
    const selectMock = vi.fn();
    callback({ select: selectMock });
    expect(selectMock).toHaveBeenCalledWith('name', 'price');
  });
});

describe('AppointmentService.findAll', () => {
  beforeEach(() => vi.clearAllMocks());

  it('com appointments.read lista sem filtro de barbeiro', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll(['appointments.read'], 'user-1');

    expectSessionVar(mocks.query, 'app.permissions', 'appointments.read');
    expectSessionVar(mocks.query, 'app.user_id', 'user-1');
    expect(mocks.appointmentWhereLookup).not.toHaveBeenCalled();
    expect(mocks.appointmentOrderBy).toHaveBeenCalled();
    expect(mocks.appointmentIncludeBarberForAll).toHaveBeenCalledWith('barber', expect.any(Function));
  });

  it('com schedule.read filtra explicitamente por barberId', async () => {
    const { servico, mocks } = criarServico();

    await servico.findAll(['schedule.read'], 'user-1');

    expectSessionVar(mocks.query, 'app.permissions', 'schedule.read');
    expectSessionVar(mocks.query, 'app.user_id', 'user-1');
    expect(mocks.appointmentWhereLookup).toHaveBeenCalledWith({ barberId: 'user-1' });
    expect(mocks.appointmentOrderBy).toHaveBeenCalled();
    expect(mocks.appointmentIncludeBarberForAll).toHaveBeenCalledWith('barber', expect.any(Function));
  });

  it('rejeita sem appointments.read nem schedule.read', async () => {
    const { servico } = criarServico();

    await expect(servico.findAll([], 'user-1')).rejects.toThrow(ForbiddenException);
  });
});

describe('AppointmentService.hardDelete', () => {
  beforeEach(() => vi.clearAllMocks());

  it('seta o contexto e exclui o agendamento', async () => {
    const { servico, mocks } = criarServico();

    await servico.hardDelete('appt-1', ['appointments.deleteown'], 'user-1');

    expectSessionVar(mocks.query, 'app.permissions', 'appointments.deleteown');
    expectSessionVar(mocks.query, 'app.user_id', 'user-1');
    expect(mocks.appointmentWhereLookup).toHaveBeenCalledWith({ id: 'appt-1' });
    expect(mocks.appointmentDeleteFirst).toHaveBeenCalled();
  });

  it('rejeita quando o agendamento nao existe', async () => {
    const { servico, mocks } = criarServico();
    mocks.appointmentDeleteFirst.mockResolvedValueOnce(null);

    await expect(
      servico.hardDelete('appt-inexistente', ['appointments.deleteown'], 'user-1'),
    ).rejects.toThrow(NotFoundException);
  });
});

describe('AppointmentService.update', () => {
  beforeEach(() => vi.clearAllMocks());

  it('seta o contexto e atualiza so os dados do cliente quando startAt/endAt nao mudam', async () => {
    const { servico, mocks } = criarServico();

    await servico.update('appt-1', { clientName: 'Novo Nome' }, ['appointments.editown'], 'user-1');

    expectSessionVar(mocks.query, 'app.permissions', 'appointments.editown');
    expectSessionVar(mocks.query, 'app.user_id', 'user-1');
    expect(mocks.appointmentSelectById).not.toHaveBeenCalled();
    expect(mocks.appointmentUpdateFirst).toHaveBeenCalledWith({ clientName: 'Novo Nome' });
  });

  it('rejeita quando so um de startAt/endAt e informado', async () => {
    const { servico } = criarServico();

    await expect(
      servico.update('appt-1', { startAt: '2026-12-21T11:00:00.000Z' }, ['appointments.editown'], 'user-1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejeita quando startAt nao e anterior a endAt', async () => {
    const { servico } = criarServico();

    await expect(
      servico.update(
        'appt-1',
        { startAt: '2026-12-21T11:00:00.000Z', endAt: '2026-12-21T10:00:00.000Z' },
        ['appointments.editown'],
        'user-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('busca o barberId atual e checa sobreposicao quando reagenda, excluindo o proprio id', async () => {
    const { servico, mocks } = criarServico();

    await servico.update(
      'appt-1',
      { startAt: '2026-12-21T11:00:00.000Z', endAt: '2026-12-21T11:30:00.000Z' },
      ['appointments.editown'],
      'user-1',
    );

    expect(mocks.appointmentSelectById).toHaveBeenCalledWith('barberId');
    expect(mocks.appointmentUpdateFirst).toHaveBeenCalledWith({
      startAt: new Date('2026-12-21T11:00:00.000Z'),
      endAt: new Date('2026-12-21T11:30:00.000Z'),
    });
  });

  it('rejeita com ConflictException quando o reagendamento colide com outro agendamento', async () => {
    const { servico, mocks } = criarServico();
    mocks.appointmentOverlapAll.mockResolvedValueOnce([{ id: 'outro-appt' }]);

    await expect(
      servico.update(
        'appt-1',
        { startAt: '2026-12-21T11:00:00.000Z', endAt: '2026-12-21T11:30:00.000Z' },
        ['appointments.editown'],
        'user-1',
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('nao conta o proprio agendamento como conflito consigo mesmo', async () => {
    const { servico, mocks } = criarServico();
    mocks.appointmentOverlapAll.mockResolvedValueOnce([{ id: 'appt-1' }]);

    await expect(
      servico.update(
        'appt-1',
        { startAt: '2026-12-21T11:00:00.000Z', endAt: '2026-12-21T11:30:00.000Z' },
        ['appointments.editown'],
        'user-1',
      ),
    ).resolves.toEqual({ id: 'appt-1', barberId: 'barber-1' });
  });

  it('rejeita quando o agendamento nao existe (busca do barberId)', async () => {
    const { servico, mocks } = criarServico();
    mocks.appointmentSelectByIdFirst.mockResolvedValueOnce(null);

    await expect(
      servico.update(
        'appt-inexistente',
        { startAt: '2026-12-21T11:00:00.000Z', endAt: '2026-12-21T11:30:00.000Z' },
        ['appointments.editown'],
        'user-1',
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejeita quando o update nao afeta nenhuma linha (RLS bloqueou)', async () => {
    const { servico, mocks } = criarServico();
    mocks.appointmentUpdateFirst.mockResolvedValueOnce(null);

    await expect(
      servico.update('appt-1', { clientName: 'Novo Nome' }, ['appointments.editown'], 'user-1'),
    ).rejects.toThrow(NotFoundException);
  });
});
