import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Weekday } from '../prisma/types.js';
import { withWorkScheduleContext } from './with-work-schedule-context.js';

interface UpdateWorkScheduleInput {
  startTime?: string;
  endTime?: string;
  closed?: boolean;
  slotIntervalMinutes?: number;
}

function parseTime(hhmm: string): string {
  return `${hhmm}:00`;
}

@Injectable()
export class WorkScheduleService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(targetUserId: string, permissions: string[], callerUserId: string) {
    if (!permissions.includes('schedules.readall') && targetUserId !== callerUserId) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    return withWorkScheduleContext(this.prisma, permissions, callerUserId, (tx) =>
      tx.orm.public.WorkSchedule
        .where({ userId: targetUserId })
        .orderBy((w) => w.weekday.asc())
        .all(),
    );
  }

  async update(
    targetUserId: string,
    weekday: Weekday,
    data: UpdateWorkScheduleInput,
    permissions: string[],
    callerUserId: string,
  ) {
    if (!permissions.includes('schedules.editall') && targetUserId !== callerUserId) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    const result = await withWorkScheduleContext(this.prisma, permissions, callerUserId, (tx) =>
      tx.orm.public.WorkSchedule.where({ userId: targetUserId, weekday }).updateFirst({
        ...(data.startTime ? { startTime: parseTime(data.startTime) } : {}),
        ...(data.endTime ? { endTime: parseTime(data.endTime) } : {}),
        ...(data.closed !== undefined ? { closed: data.closed } : {}),
        ...(data.slotIntervalMinutes !== undefined
          ? { slotIntervalMinutes: data.slotIntervalMinutes }
          : {}),
      }),
    );

    if (result === null) {
      throw new ForbiddenException('Permissão insuficiente.');
    }
    return result;
  }
}
