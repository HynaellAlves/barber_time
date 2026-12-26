import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { withPublicBooking } from '../public-booking/with-public-booking-context.js';
import { generateLookupCode } from './lookup-code.js';
import { withAppointmentContext, withLookupCode } from './with-appointment-context.js';

interface CreateAppointmentInput {
  barbershopId: string;
  barberId: string;
  startAt: string;
  endAt: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  serviceIds: string[];
}

const MAX_LOOKUP_CODE_ATTEMPTS = 5;

@Injectable()
export class AppointmentService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateAppointmentInput) {
    const startAt = new Date(data.startAt);
    const endAt = new Date(data.endAt);

    if (startAt >= endAt) {
      throw new BadRequestException('startAt deve ser anterior a endAt.');
    }

    if (!data.serviceIds || data.serviceIds.length === 0) {
      throw new BadRequestException('Informe ao menos um serviço.');
    }

    const barbershop = await this.prisma.db.orm.public.Barbershop.first({ id: data.barbershopId });
    if (!barbershop) {
      throw new BadRequestException('Barbershop informada não existe.');
    }

    const barber = await this.prisma.db.orm.public.User.first({ id: data.barberId });
    if (!barber || barber.role !== 'BARBER') {
      throw new BadRequestException('barberId informado não é um barbeiro.');
    }

    const vinculo = await this.prisma.db.orm.public.BarbershopUser
      .where({ barbershopId: data.barbershopId, userId: data.barberId })
      .first();
    if (!vinculo) {
      throw new BadRequestException('O barbeiro informado não pertence a essa barbershop.');
    }

    const services = await withPublicBooking(this.prisma, (tx) =>
      tx.orm.public.Service
        .where({ barbershopId: data.barbershopId, deactivatedAt: null })
        .where((s) => s.id.in(data.serviceIds))
        .all(),
    );
    if (services.length !== data.serviceIds.length) {
      throw new BadRequestException(
        'Um ou mais serviços informados são inválidos para essa barbershop.',
      );
    }

    for (let attempt = 0; attempt < MAX_LOOKUP_CODE_ATTEMPTS; attempt++) {
      const lookupCode = generateLookupCode();

      try {
        return await withLookupCode(this.prisma, lookupCode, async (tx) => {
          const appointment = await tx.orm.public.Appointment.create({
            barbershopId: data.barbershopId,
            barberId: data.barberId,
            startAt,
            endAt,
            clientName: data.clientName,
            clientPhone: data.clientPhone,
            clientEmail: data.clientEmail,
            lookupCode,
          });

          await tx.orm.public.AppointmentService.createAndCount(
            services.map((service) => ({
              appointmentId: appointment.id,
              serviceId: service.id,
              name: service.name,
              durationMinutes: service.durationMinutes,
              price: service.price,
            })),
          );

          return appointment;
        });
      } catch (err) {
        const sql = err as { sqlState?: string; constraint?: string } | null;
        const isCollision = sql?.sqlState === '23505' && sql.constraint === 'Appointment_lookupCode_key';

        if (!isCollision) throw err;
      }
    }

    throw new Error('Não foi possível gerar um código de localização único.');
  }

  async findByLookupCode(code: string) {
    return withLookupCode(this.prisma, code, (tx) =>
      tx.orm.public.Appointment
        .where((a) => a.lookupCode.eq(code))
        .select('id', 'startAt', 'endAt')
        .include('barbershop', (b) => b.select('name'))
        .include('barber', (b) => b.select('name'))
        .include('appointmentServices', (as) => as.select('name', 'price'))
        .first(),
    );
  }

  findAll(permissions: string[], userId: string) {
    return withAppointmentContext(this.prisma, permissions, userId, (tx) => {
      if (permissions.includes('appointments.read')) {
        return tx.orm.public.Appointment.orderBy((a) => a.startAt.asc()).all();
      }

      if (permissions.includes('schedule.read')) {
        return tx.orm.public.Appointment
          .where({ barberId: userId })
          .orderBy((a) => a.startAt.asc())
          .all();
      }

      throw new ForbiddenException('Permissão insuficiente.');
    });
  }

  async hardDelete(id: string, permissions: string[], userId: string) {
    const result = await withAppointmentContext(this.prisma, permissions, userId, (tx) =>
      tx.orm.public.Appointment.where({ id }).deleteFirst(),
    );
    if (!result) {
      throw new NotFoundException('Agendamento não encontrado.');
    }
    return result;
  }
}
