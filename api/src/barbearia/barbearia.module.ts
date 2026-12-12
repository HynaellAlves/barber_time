import { Module } from '@nestjs/common';
import { BarbeariaService } from './barbearia.service.js';
import { BarbeariaController } from './barbearia.controller.js';

@Module({
  controllers: [BarbeariaController],
  providers: [BarbeariaService],
})
export class BarbeariaModule {}
