import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { UserService } from './user.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import { UserPermissaoGuard } from './user-permissao.guard.js';

interface CreateUserBody {
  nome: string;
  role: string;
  email: string;
  senha: string;
  barbeariaId?: string;
}

interface UpdateUserBody {
  nome?: string;
  email?: string;
  barbeariaId?: string;
}

type RequestComUsuario = { user: { userId: string; permissoes: string[] } };

@Controller('users')
@UseGuards(JwtAuthGuard, UserPermissaoGuard)
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  @Post()
  async create(@Body() body: CreateUserBody, @Req() req: RequestComUsuario) {
    const resultado = await this.userService.create(body);
    await this.auditoriaService.registrarUsuario(req.user.userId, 'CRIAR', resultado);
    return resultado;
  }

  @Get()
  findAll() {
    return this.userService.findAll();
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() body: UpdateUserBody,
    @Req() req: RequestComUsuario,
  ) {
    const resultado = await this.userService.update(id, body);
    await this.auditoriaService.registrarUsuario(req.user.userId, 'EDITAR', resultado);
    return resultado;
  }

  @Post(':id/desativar')
  async desativar(@Param('id') id: string, @Req() req: RequestComUsuario) {
    const resultado = await this.userService.desativar(id);
    await this.auditoriaService.registrarUsuario(req.user.userId, 'DESATIVAR', resultado);
    return resultado;
  }

  @Post(':id/reativar')
  async reativar(@Param('id') id: string, @Req() req: RequestComUsuario) {
    const resultado = await this.userService.reativar(id);
    await this.auditoriaService.registrarUsuario(req.user.userId, 'ATIVAR', resultado);
    return resultado;
  }
}
