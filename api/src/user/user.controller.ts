import { Body, Controller, Get, Post } from '@nestjs/common';
import { UserService } from './user.service.js';
import { Role } from '../generated/prisma/enums.js';

interface CreateUserBody {
  nome: string;
  role: Role;
  email: string;
  senha: string;
  barbeariaId?: string;
}

@Controller('users')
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
}
