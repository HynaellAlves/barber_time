import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { BarbershopService } from './barbershop.service.js';
import { BarbershopController } from './barbershop.controller.js';

@Module({
  imports: [AuthModule, AuditModule],
  controllers: [BarbershopController],
  providers: [BarbershopService],
})
export class BarbershopModule {}
