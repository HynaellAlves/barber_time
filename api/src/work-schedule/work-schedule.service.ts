import { ForbiddenException, Injectable } from '@nestjs/common';
import type { Weekday } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { isRecordNotFound } from '../prisma/record-not-found.js';
import { withWorkScheduleContext } from './with-work-schedule-context.js';

interface UpdateWorkScheduleInput {
  startTime?: string;
  endTime?: string;
  closed?: boolean;
  slotIntervalMinutes?: number;
}

function parseTime(hhmm: string): Date {
  return new Date(`1970-01-01T${hhmm}:00Z`);
}

@Injectable()
export class WorkScheduleService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(targetUserId: string, permissions: string[], callerUserId: string) {
    return withWorkScheduleContext(this.prisma, permissions, callerUserId, (tx) =>
      tx.workSchedule.findMany({
        where: { userId: targetUserId },
        orderBy: { weekday: 'asc' },
      }),
    );
  }

  async update(
    targetUserId: string,
    weekday: Weekday,
    data: UpdateWorkScheduleInput,
    permissions: string[],
    callerUserId: string,
  ) {
    try {
      return await withWorkScheduleContext(this.prisma, permissions, callerUserId, (tx) =>
        tx.workSchedule.update({
          where: { userId_weekday: { userId: targetUserId, weekday } },
          data: {
            ...(data.startTime ? { startTime: parseTime(data.startTime) } : {}),
            ...(data.endTime ? { endTime: parseTime(data.endTime) } : {}),
            ...(data.closed !== undefined ? { closed: data.closed } : {}),
            ...(data.slotIntervalMinutes !== undefined
              ? { slotIntervalMinutes: data.slotIntervalMinutes }
              : {}),
          },
        }),
      );
    } catch (err) {
      if (isRecordNotFound(err)) {
        throw new ForbiddenException('Permissão insuficiente.');
      }
      throw err;
    }
  }
}
