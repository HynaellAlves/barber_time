import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AuditoriaModule } from '../auditoria/auditoria.module.js';
import { PerfilService } from './perfil.service.js';
import { PerfilController } from './perfil.controller.js';

@Module({
  imports: [AuthModule, AuditoriaModule],
  controllers: [PerfilController],
  providers: [PerfilService],
})
export class PerfilModule {}
