import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { WorkScheduleService } from './work-schedule.service.js';
import { WorkScheduleController } from './work-schedule.controller.js';

@Module({
  imports: [AuthModule, AuditModule],
  controllers: [WorkScheduleController],
  providers: [WorkScheduleService],
})
export class WorkScheduleModule {}
