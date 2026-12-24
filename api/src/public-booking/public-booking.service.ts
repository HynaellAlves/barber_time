import { BadRequestException, Injectable } from '@nestjs/common';
import type { Weekday } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { withPublicBooking } from './with-public-booking-context.js';

const WEEKDAYS: Weekday[] = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'];

function timeToMinutes(time: Date): number {
  return time.getUTCHours() * 60 + time.getUTCMinutes();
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
    return this.prisma.barbershop.findMany({
      select: { id: true, name: true },
    });
  }

  async findBarbers(barbershopId: string) {
    const links = await this.prisma.barbershopUser.findMany({
      where: { barbershopId, user: { role: 'BARBER', deactivatedAt: null } },
      select: { user: { select: { id: true, name: true } } },
    });
    return links.map((link) => link.user);
  }

  findServices(barbershopId: string) {
    return this.prisma.service.findMany({
      where: { barbershopId, deactivatedAt: null },
      select: { id: true, name: true, durationMinutes: true, price: true },
    });
  }

  async findAvailability(
    barbershopId: string,
    barberId: string,
    date: string,
    weekday: Weekday,
    durationMinutes: number,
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

    const workSchedule = await this.prisma.workSchedule.findUnique({
      where: { userId_weekday: { userId: barberId, weekday } },
    });

    if (!workSchedule || workSchedule.closed) {
      return [];
    }

    const barbershopUser = await this.prisma.barbershopUser.findUnique({
      where: { barbershopId_userId: { barbershopId, userId: barberId } },
    });

    if (!barbershopUser) {
      throw new BadRequestException('Barbeiro não vinculado a essa barbearia.');
    }

    const { slotIntervalMinutes } = barbershopUser;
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
      tx.appointment.findMany({
        where: { barberId, startAt: { gte: dayStart, lte: dayEnd } },
        select: { startAt: true, endAt: true },
      }),
    );

    const now = new Date();
    return candidates.filter((candidate) => {
      if (candidate.startAt < now) {
        return false;
      }
      return !appointments.some(
        (appointment) =>
          candidate.startAt < appointment.endAt && appointment.startAt < candidate.endAt,
      );
    });
  }
}
