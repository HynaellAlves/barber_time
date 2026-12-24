import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { ServiceService } from './service.service.js';
import { ServiceController } from './service.controller.js';

@Module({
  imports: [AuthModule, AuditModule],
  controllers: [ServiceController],
  providers: [ServiceService],
})
export class ServiceModule {}
