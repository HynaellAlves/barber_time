import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import { BarbeariaPermissaoGuard } from './barbearia-permissao.guard.js';
import { BarbeariaService } from './barbearia.service.js';

type RequestComUsuario = { user: { userId: string; permissoes: string[] } };

@Controller('barbearias')
@UseGuards(JwtAuthGuard, BarbeariaPermissaoGuard)
export class BarbeariaController {
  constructor(
    private readonly barbeariaService: BarbeariaService,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  @Post()
  async create(@Body() body: { nome: string }, @Req() req: RequestComUsuario) {
    const resultado = await this.barbeariaService.create(body, req.user.permissoes);
    await this.auditoriaService.registrarBarbearia(
      req.user.userId,
      'CRIAR',
      resultado,
      req.user.permissoes,
    );
    return resultado;
  }

  @Get()
  findAll(@Req() req: RequestComUsuario) {
    return this.barbeariaService.findAll(req.user.permissoes);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() body: { nome: string },
    @Req() req: RequestComUsuario,
  ) {
    const resultado = await this.barbeariaService.update(id, body, req.user.permissoes);
    await this.auditoriaService.registrarBarbearia(
      req.user.userId,
      'EDITAR',
      resultado,
      req.user.permissoes,
    );
    return resultado;
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: RequestComUsuario) {
    const resultado = await this.barbeariaService.remove(id, req.user.permissoes);
    await this.auditoriaService.registrarBarbearia(
      req.user.userId,
      'EXCLUIR',
      resultado,
      req.user.permissoes,
    );
    return resultado;
  }
}
