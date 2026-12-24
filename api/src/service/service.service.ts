import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { isForeignKeyViolation } from '../prisma/foreign-key-violation.js';
import { withServiceContext } from './with-service-context.js';

interface CreateServiceInput {
  barbershopId: string;
  name: string;
  durationMinutes: number;
  price: number;
}

interface UpdateServiceInput {
  name?: string;
  durationMinutes?: number;
  price?: number;
}

@Injectable()
export class ServiceService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateServiceInput, permissions: string[], userId: string) {
    try {
      return await withServiceContext(this.prisma, permissions, userId, (tx) =>
        tx.service.create({ data }),
      );
    } catch (err) {
      if (isForeignKeyViolation(err)) {
        throw new BadRequestException('Barbershop informada não existe.');
      }
      throw err;
    }
  }

  findAll(permissions: string[], userId: string) {
    return withServiceContext(this.prisma, permissions, userId, (tx) =>
      tx.service.findMany({ orderBy: { createdAt: 'asc' } }),
    );
  }

  update(id: string, data: UpdateServiceInput, permissions: string[], userId: string) {
    return withServiceContext(this.prisma, permissions, userId, (tx) =>
      tx.service.update({ where: { id }, data }),
    );
  }

  deactivate(id: string, permissions: string[], userId: string) {
    return withServiceContext(this.prisma, permissions, userId, (tx) =>
      tx.service.update({ where: { id }, data: { deactivatedAt: new Date() } }),
    );
  }

  reactivate(id: string, permissions: string[], userId: string) {
    return withServiceContext(this.prisma, permissions, userId, (tx) =>
      tx.service.update({ where: { id }, data: { deactivatedAt: null } }),
    );
  }
}
