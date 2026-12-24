import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Weekday } from '../generated/prisma/client.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuditService } from '../audit/audit.service.js';
import { WorkSchedulePermissionGuard } from './work-schedule-permission.guard.js';
import { WorkScheduleService } from './work-schedule.service.js';
import { WEEKDAYS } from './weekdays.js';

type RequestWithUser = { user: { userId: string; permissions: string[] } };

interface UpdateWorkScheduleBody {
  startTime?: string;
  endTime?: string;
  closed?: boolean;
  slotIntervalMinutes?: number;
}

function parseWeekday(value: string): Weekday {
  if (!(WEEKDAYS as readonly string[]).includes(value)) {
    throw new BadRequestException('weekday inválido.');
  }
  return value as Weekday;
}

@Controller('work-schedules')
@UseGuards(JwtAuthGuard, WorkSchedulePermissionGuard)
export class WorkScheduleController {
  constructor(
    private readonly workScheduleService: WorkScheduleService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  findAll(@Query('userId') userId: string | undefined, @Req() req: RequestWithUser) {
    const targetUserId = userId ?? req.user.userId;
    return this.workScheduleService.findAll(targetUserId, req.user.permissions, req.user.userId);
  }

  @Patch(':userId/:weekday')
  async update(
    @Param('userId') userId: string,
    @Param('weekday') weekday: string,
    @Body() body: UpdateWorkScheduleBody,
    @Req() req: RequestWithUser,
  ) {
    const result = await this.workScheduleService.update(
      userId,
      parseWeekday(weekday),
      body,
      req.user.permissions,
      req.user.userId,
    );
    await this.auditService.recordWorkSchedule(req.user.userId, 'EDIT', result, req.user.permissions);
    return result;
  }
}
