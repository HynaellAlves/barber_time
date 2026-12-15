import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuditoriaPermissaoGuard } from './auditoria-permissao.guard.js';
import { AuditoriaService } from './auditoria.service.js';

@Controller('auditoria')
@UseGuards(JwtAuthGuard, AuditoriaPermissaoGuard)
export class AuditoriaController {
  constructor(private readonly auditoriaService: AuditoriaService) {}

  @Get()
  findAll(@Query('entidade') entidade?: string, @Query('userEmail') userEmail?: string) {
    return this.auditoriaService.findAll({ entidade, userEmail });
  }
}
