import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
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

    const barbershop = await this.prisma.barbershop.findUnique({
      where: { id: data.barbershopId },
    });
    if (!barbershop) {
      throw new BadRequestException('Barbershop informada não existe.');
    }

    const barber = await this.prisma.user.findUnique({ where: { id: data.barberId } });
    if (!barber || barber.role !== 'BARBER') {
      throw new BadRequestException('barberId informado não é um barbeiro.');
    }

    const vinculo = await this.prisma.barbershopUser.findUnique({
      where: { barbershopId_userId: { barbershopId: data.barbershopId, userId: data.barberId } },
    });
    if (!vinculo) {
      throw new BadRequestException('O barbeiro informado não pertence a essa barbershop.');
    }

    const services = await this.prisma.service.findMany({
      where: {
        id: { in: data.serviceIds },
        barbershopId: data.barbershopId,
        deactivatedAt: null,
      },
    });
    if (services.length !== data.serviceIds.length) {
      throw new BadRequestException(
        'Um ou mais serviços informados são inválidos para essa barbershop.',
      );
    }

    for (let attempt = 0; attempt < MAX_LOOKUP_CODE_ATTEMPTS; attempt++) {
      const lookupCode = generateLookupCode();

      try {
        return await withLookupCode(this.prisma, lookupCode, async (tx) => {
          const appointment = await tx.appointment.create({
            data: {
              barbershopId: data.barbershopId,
              barberId: data.barberId,
              startAt,
              endAt,
              clientName: data.clientName,
              clientPhone: data.clientPhone,
              clientEmail: data.clientEmail,
              lookupCode,
            },
          });

          await tx.appointmentService.createMany({
            data: services.map((service) => ({
              appointmentId: appointment.id,
              serviceId: service.id,
              price: service.price,
            })),
          });

          return appointment;
        });
      } catch (err) {
        const isCollision =
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === 'P2002' &&
          (err.meta?.target as string[] | undefined)?.includes('lookupCode');

        if (!isCollision) throw err;
      }
    }

    throw new Error('Não foi possível gerar um código de localização único.');
  }

  async findByLookupCode(code: string) {
    return withLookupCode(this.prisma, code, (tx) =>
      tx.appointment.findFirst({
        where: { lookupCode: code },
        select: {
          id: true,
          startAt: true,
          endAt: true,
          barbershop: { select: { name: true } },
          barber: { select: { name: true } },
          services: {
            select: {
              price: true,
              service: { select: { name: true } },
            },
          },
        },
      }),
    );
  }

  findAll(permissions: string[], userId: string) {
    return withAppointmentContext(this.prisma, permissions, userId, (tx) =>
      tx.appointment.findMany({ orderBy: { startAt: 'asc' } }),
    );
  }
}
