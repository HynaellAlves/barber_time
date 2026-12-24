import type { Prisma } from '../generated/prisma/client.js';
import { WEEKDAYS } from './weekdays.js';

export function seedWorkSchedules(tx: Prisma.TransactionClient, userId: string, barbershopId: string) {
  return tx.workSchedule.createMany({
    data: WEEKDAYS.map((weekday) => ({
      userId,
      barbershopId,
      weekday,
      startTime: new Date('1970-01-01T09:00:00Z'),
      endTime: new Date('1970-01-01T18:00:00Z'),
      closed: true,
    })),
    skipDuplicates: true,
  });
}
