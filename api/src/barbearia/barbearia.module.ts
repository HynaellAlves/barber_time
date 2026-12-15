import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AuditoriaModule } from '../auditoria/auditoria.module.js';
import { BarbeariaService } from './barbearia.service.js';
import { BarbeariaController } from './barbearia.controller.js';

@Module({
  imports: [AuthModule, AuditoriaModule],
  controllers: [BarbeariaController],
  providers: [BarbeariaService],
})
export class BarbeariaModule {}
