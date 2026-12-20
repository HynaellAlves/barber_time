import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { withBarbershopContext } from './with-barbershop-context.js';

@Injectable()
export class BarbershopService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: { name: string }, permissions: string[]) {
    return withBarbershopContext(this.prisma, permissions, (tx) => tx.barbershop.create({ data }));
  }

  findAll(permissions: string[]) {
    return withBarbershopContext(this.prisma, permissions, (tx) => tx.barbershop.findMany());
  }

  update(id: string, data: { name: string }, permissions: string[]) {
    return withBarbershopContext(this.prisma, permissions, (tx) => tx.barbershop.update({ where: { id }, data }));
  }

  remove(id: string, permissions: string[]) {
    return withBarbershopContext(this.prisma, permissions, (tx) => tx.barbershop.delete({ where: { id } }));
  }
}
