import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PerfilPermissaoGuard } from './perfil-permissao.guard.js';
import { PerfilService } from './perfil.service.js';

@Controller('perfis')
@UseGuards(JwtAuthGuard, PerfilPermissaoGuard)
export class PerfilController {
  constructor(private readonly perfilService: PerfilService) {}

  @Get()
  findAll() {
    return this.perfilService.findAll();
  }

  @Post()
  create(@Body() body: { nome: string; descricao: string }) {
    return this.perfilService.create(body);
  }

  @Post(':id/permissoes')
  atribuir(@Param('id') id: string, @Body() body: { permissaoId: string }) {
    return this.perfilService.atribuir(id, body.permissaoId);
  }

  @Delete(':id/permissoes/:permissaoId')
  revogar(@Param('id') id: string, @Param('permissaoId') permissaoId: string) {
    return this.perfilService.revogar(id, permissaoId);
  }
}
