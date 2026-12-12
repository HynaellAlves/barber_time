import { Body, Controller, Get, Post } from '@nestjs/common';
import { BarbeariaService } from './barbearia.service.js';

@Controller('barbearias')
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
