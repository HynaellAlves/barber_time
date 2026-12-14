import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BarbeariaService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: { nome: string }) {
    return this.prisma.barbearia.create({ data });
  }

  findAll() {
    return this.prisma.barbearia.findMany();
  }

  update(id: string, data: { nome: string }) {
    return this.prisma.barbearia.update({ where: { id }, data });
  }

  remove(id: string) {
    return this.prisma.barbearia.delete({ where: { id } });
  }
}
