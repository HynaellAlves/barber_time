import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { UserService } from './user.service.js';
import { Role } from '../generated/prisma/enums.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { UserPermissaoGuard } from './user-permissao.guard.js';

interface CreateUserBody {
  nome: string;
  role: Role;
  email: string;
  senha: string;
  barbeariaId?: string;
}

interface UpdateUserBody {
  nome?: string;
  email?: string;
  barbeariaId?: string;
}

@Controller('users')
@UseGuards(JwtAuthGuard, UserPermissaoGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  create(@Body() body: CreateUserBody) {
    return this.userService.create(body);
  }

  @Get()
  findAll() {
    return this.userService.findAll();
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateUserBody) {
    return this.userService.update(id, body);
  }

  @Post(':id/desativar')
  desativar(@Param('id') id: string) {
    return this.userService.desativar(id);
  }

  @Post(':id/reativar')
  reativar(@Param('id') id: string) {
    return this.userService.reativar(id);
  }
}
