import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Weekday } from '../prisma/types.js';
import { withPublicBooking } from './with-public-booking-context.js';

const WEEKDAYS: Weekday[] = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'];

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':');
  return Number(hours) * 60 + Number(minutes);
}

function minutesToDateTime(baseDate: string, minutes: number): Date {
  const result = new Date(`${baseDate}T00:00:00.000Z`);
  result.setUTCMinutes(minutes);
  return result;
}

@Injectable()
export class PublicBookingService {
  constructor(private readonly prisma: PrismaService) {}

  findBarbershops() {
    return this.prisma.db.orm.public.Barbershop.select('id', 'name').all();
  }

  async findBarbers(barbershopId: string) {
    const links = await this.prisma.db.orm.public.BarbershopUser.where((bu, { fns }) =>
      fns.and(
        bu.barbershopId.eq(barbershopId),
        bu.user.some((u, { fns: userFns }) =>
          userFns.and(u.role.eq('BARBER'), u.deactivatedAt.isNull()),
        ),
      ),
    )
      .include('user', (u) => u.select('id', 'name'))
      .all();
    return links.map((link) => link.user);
  }

  findServices(barberId: string) {
    return withPublicBooking(this.prisma, (tx) =>
      tx.orm.public.Service.where({ barberId, deactivatedAt: null })
        .select('id', 'name', 'durationMinutes', 'price')
        .all(),
    );
  }

  async findAvailability(
    barbershopId: string,
    barberId: string,
    date: string,
    weekday: Weekday,
    durationMinutes: number,
    excludeAppointmentId?: string,
  ) {
    if (!WEEKDAYS.includes(weekday)) {
      throw new BadRequestException('Dia da semana inválido.');
    }
    if (!durationMinutes || durationMinutes <= 0) {
      throw new BadRequestException('durationMinutes deve ser maior que zero.');
    }
    if (Number.isNaN(new Date(`${date}T00:00:00.000Z`).getTime())) {
      throw new BadRequestException('Data inválida.');
    }

    const workSchedule = await this.prisma.db.orm.public.WorkSchedule.where({
      userId: barberId,
      weekday,
    }).first();

    if (!workSchedule || workSchedule.closed) {
      return [];
    }

    if (workSchedule.barbershopId !== barbershopId) {
      throw new BadRequestException('Barbeiro não vinculado a essa barbearia.');
    }

    const { slotIntervalMinutes } = workSchedule;
    const startMinutes = timeToMinutes(workSchedule.startTime);
    const endMinutes = timeToMinutes(workSchedule.endTime);

    const candidates: { startAt: Date; endAt: Date }[] = [];
    for (
      let minutes = startMinutes;
      minutes + durationMinutes <= endMinutes;
      minutes += slotIntervalMinutes
    ) {
      candidates.push({
        startAt: minutesToDateTime(date, minutes),
        endAt: minutesToDateTime(date, minutes + durationMinutes),
      });
    }

    const dayStart = new Date(`${date}T00:00:00.000Z`);
    const dayEnd = new Date(`${date}T23:59:59.999Z`);

    const appointments = await withPublicBooking(this.prisma, (tx) =>
      tx.orm.public.Appointment.where((a, { fns }) =>
        fns.and(a.barberId.eq(barberId), a.startAt.gte(dayStart), a.startAt.lte(dayEnd)),
      )
        .select('id', 'startAt', 'endAt')
        .all(),
    );
    const conflitos = excludeAppointmentId
      ? appointments.filter((appointment) => appointment.id !== excludeAppointmentId)
      : appointments;

    const now = new Date();
    return candidates.filter((candidate) => {
      if (candidate.startAt < now) {
        return false;
      }
      return !conflitos.some(
        (appointment) =>
          candidate.startAt < appointment.endAt && appointment.startAt < candidate.endAt,
      );
    });
  }
}
