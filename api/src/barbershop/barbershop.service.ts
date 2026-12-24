import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { withBarbershopContext } from './with-barbershop-context.js';

@Injectable()
export class BarbershopService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: { name: string }, permissions: string[]) {
    return withBarbershopContext(this.prisma, permissions, (tx) => tx.orm.public.Barbershop.create(data));
  }

  findAll(permissions: string[]) {
    return withBarbershopContext(this.prisma, permissions, (tx) => tx.orm.public.Barbershop.all());
  }

  async update(id: string, data: { name: string }, permissions: string[]) {
    const result = await withBarbershopContext(this.prisma, permissions, (tx) =>
      tx.orm.public.Barbershop.where({ id }).updateFirst(data),
    );
    if (!result) {
      throw new NotFoundException('Barbershop não encontrada.');
    }
    return result;
  }

  async remove(id: string, permissions: string[]) {
    const result = await withBarbershopContext(this.prisma, permissions, (tx) =>
      tx.orm.public.Barbershop.where({ id }).deleteFirst(),
    );
    if (!result) {
      throw new NotFoundException('Barbershop não encontrada.');
    }
    return result;
  }
}
