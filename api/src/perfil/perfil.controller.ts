import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import { PerfilPermissaoGuard } from './perfil-permissao.guard.js';
import { PerfilService } from './perfil.service.js';

type RequestComUsuario = { user: { userId: string; permissoes: string[] } };

@Controller('perfis')
@UseGuards(JwtAuthGuard, PerfilPermissaoGuard)
export class PerfilController {
  constructor(
    private readonly perfilService: PerfilService,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  @Get()
  findAll(@Req() req: RequestComUsuario) {
    return this.perfilService.findAll(req.user.permissoes);
  }

  @Post()
  async create(@Body() body: { nome: string; descricao: string }, @Req() req: RequestComUsuario) {
    const resultado = await this.perfilService.create(body);
    await this.auditoriaService.registrarPerfil(
      req.user.userId,
      'CRIAR',
      resultado,
      req.user.permissoes,
    );
    return resultado;
  }

  @Post(':id/permissoes')
  async atribuir(
    @Param('id') id: string,
    @Body() body: { permissaoId: string },
    @Req() req: RequestComUsuario,
  ) {
    const resultado = await this.perfilService.atribuir(id, body.permissaoId);
    await this.auditoriaService.registrarPerfilPermissao(
      req.user.userId,
      'ATRIBUIR_PERMISSAO',
      resultado,
      req.user.permissoes,
    );
    return resultado;
  }

  @Delete(':id/permissoes/:permissaoId')
  async revogar(
    @Param('id') id: string,
    @Param('permissaoId') permissaoId: string,
    @Req() req: RequestComUsuario,
  ) {
    const resultado = await this.perfilService.revogar(id, permissaoId);
    await this.auditoriaService.registrarPerfilPermissao(
      req.user.userId,
      'REVOGAR_PERMISSAO',
      resultado,
      req.user.permissoes,
    );
    return resultado;
  }
}
