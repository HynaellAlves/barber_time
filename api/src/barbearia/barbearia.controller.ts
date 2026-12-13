import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { BarbeariaPermissaoGuard } from './barbearia-permissao.guard.js';
import { BarbeariaService } from './barbearia.service.js';

@Controller('barbearias')
@UseGuards(JwtAuthGuard, BarbeariaPermissaoGuard)
export class BarbeariaController {
  constructor(private readonly barbeariaService: BarbeariaService) {}

  @Post()
  create(@Body() body: { nome: string }) {
    return this.barbeariaService.create(body);
  }

  @Get()
  findAll() {
    return this.barbeariaService.findAll();
  }
}
