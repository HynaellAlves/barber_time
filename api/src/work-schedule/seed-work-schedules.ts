import type { Tx } from '../prisma/types.js';
import { WEEKDAYS } from './weekdays.js';

export async function seedWorkSchedules(tx: Tx, userId: string, barbershopId: string) {
  await tx.orm.public.WorkSchedule.createAll(
    WEEKDAYS.map((weekday) => ({
      userId,
      barbershopId,
      weekday,
      startTime: '09:00:00',
      endTime: '18:00:00',
      closed: true,
    })),
    { onConflict: 'skip', conflictOn: ['userId', 'weekday'] },
  );
}
