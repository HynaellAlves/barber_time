import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BigNumber } from 'bignumber.js';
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
        tx.orm.public.Service.create({ ...data, price: new BigNumber(data.price) }),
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
      tx.orm.public.Service.orderBy((s) => s.createdAt.asc()).all(),
    );
  }

  async update(id: string, data: UpdateServiceInput, permissions: string[], userId: string) {
    const { price, ...rest } = data;
    const result = await withServiceContext(this.prisma, permissions, userId, (tx) =>
      tx.orm.public.Service.where({ id }).updateFirst({
        ...rest,
        ...(price !== undefined ? { price: new BigNumber(price) } : {}),
      }),
    );
    if (!result) {
      throw new NotFoundException('Serviço não encontrado.');
    }
    return result;
  }

  async deactivate(id: string, permissions: string[], userId: string) {
    const result = await withServiceContext(this.prisma, permissions, userId, (tx) =>
      tx.orm.public.Service.where({ id }).updateFirst({ deactivatedAt: new Date() }),
    );
    if (!result) {
      throw new NotFoundException('Serviço não encontrado.');
    }
    return result;
  }

  async reactivate(id: string, permissions: string[], userId: string) {
    const result = await withServiceContext(this.prisma, permissions, userId, (tx) =>
      tx.orm.public.Service.where({ id }).updateFirst({ deactivatedAt: null }),
    );
    if (!result) {
      throw new NotFoundException('Serviço não encontrado.');
    }
    return result;
  }

  async hardDelete(id: string, permissions: string[], userId: string) {
    const result = await withServiceContext(this.prisma, permissions, userId, (tx) =>
      tx.orm.public.Service.where({ id }).deleteFirst(),
    );
    if (!result) {
      throw new NotFoundException('Serviço não encontrado.');
    }
    return result;
  }
}
