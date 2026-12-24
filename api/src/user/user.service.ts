import { BadRequestException, Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { isForeignKeyViolation } from '../prisma/foreign-key-violation.js';
import { withUserContext } from './with-user-context.js';
import { assignHomePermission } from '../permission/assign-home-permission.js';
import { seedWorkSchedules } from '../work-schedule/seed-work-schedules.js';

interface CreateUserInput {
  name: string;
  role: string;
  email: string;
  password: string;
  barbershopId?: string;
  slotIntervalMinutes?: number;
}

interface UpdateUserInput {
  name?: string;
  email?: string;
  role?: string;
  barbershopId?: string;
  slotIntervalMinutes?: number;
}

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateUserInput, permissions: string[]) {
    if (data.role === 'BARBER' && !data.barbershopId) {
      throw new BadRequestException('barbershopId é obrigatório para usuários do tipo BARBER.');
    }

    if (data.role === 'ADMIN' && data.barbershopId) {
      throw new BadRequestException('Usuários ADMIN não podem ser vinculados a uma barbershop.');
    }

    if (data.slotIntervalMinutes !== undefined && data.role !== 'BARBER') {
      throw new BadRequestException('Apenas usuários BARBER podem ter slotIntervalMinutes.');
    }

    const passwordHash = await argon2.hash(data.password);

    try {
      return await withUserContext(this.prisma, permissions, async (tx) => {
        const user = await tx.user.create({
          data: {
            name: data.name,
            role: data.role,
            credential: {
              create: {
                email: data.email,
                password: passwordHash,
              },
            },
          },
        });

        if (data.role === 'BARBER' && data.barbershopId) {
          await tx.barbershopUser.create({
            data: {
              userId: user.id,
              barbershopId: data.barbershopId,
              ...(data.slotIntervalMinutes !== undefined
                ? { slotIntervalMinutes: data.slotIntervalMinutes }
                : {}),
            },
          });
          await seedWorkSchedules(tx, user.id, data.barbershopId);
        }

        const profile = await tx.profile.findUnique({ where: { role: data.role } });
        if (profile) {
          await assignHomePermission(tx, profile.id, data.role);
        }

        return tx.user.findUniqueOrThrow({
          where: { id: user.id },
          select: {
            id: true,
            name: true,
            role: true,
            createdAt: true,
            credential: { select: { email: true } },
            barbershopLinks: { select: { barbershopId: true } },
          },
        });
      });
    } catch (err) {
      if (isForeignKeyViolation(err)) {
        throw new BadRequestException('Barbershop informada não existe.');
      }
      throw err;
    }
  }

  findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        name: true,
        role: true,
        createdAt: true,
        deactivatedAt: true,
        credential: { select: { email: true } },
        barbershopLinks: { select: { barbershopId: true } },
      },
    });
  }

  async update(id: string, data: UpdateUserInput, permissions: string[]) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { barbershopLinks: true },
    });
    if (!user) {
      throw new BadRequestException('Usuário não encontrado.');
    }

    const roleFinal = data.role ?? user.role;
    const temVinculoExistente = user.barbershopLinks.length > 0;

    if (roleFinal === 'ADMIN' && data.barbershopId) {
      throw new BadRequestException('Usuários ADMIN não podem ser vinculados a uma barbershop.');
    }

    if (roleFinal === 'BARBER' && !data.barbershopId && !temVinculoExistente) {
      throw new BadRequestException('barbershopId é obrigatório para usuários do tipo BARBER.');
    }

    if (data.barbershopId && roleFinal !== 'BARBER') {
      throw new BadRequestException('Apenas usuários BARBER podem ser vinculados a uma barbershop.');
    }

    if (data.slotIntervalMinutes !== undefined && roleFinal !== 'BARBER') {
      throw new BadRequestException('Apenas usuários BARBER podem ter slotIntervalMinutes.');
    }

    if (data.slotIntervalMinutes !== undefined && !data.barbershopId && user.barbershopLinks.length > 1) {
      throw new BadRequestException(
        'Informe barbershopId para atualizar o intervalo quando o usuário tiver mais de um vínculo.',
      );
    }

    try {
      return await withUserContext(this.prisma, permissions, async (tx) => {
        if (data.name || data.email || data.role) {
          await tx.user.update({
            where: { id },
            data: {
              ...(data.name ? { name: data.name } : {}),
              ...(data.role ? { role: data.role } : {}),
              ...(data.email
                ? { credential: { update: { email: data.email } } }
                : {}),
            },
          });
        }

        if (data.role && roleFinal !== 'BARBER') {
          await tx.barbershopUser.deleteMany({ where: { userId: id } });
        }

        if (data.barbershopId) {
          await tx.barbershopUser.upsert({
            where: { barbershopId_userId: { barbershopId: data.barbershopId, userId: id } },
            update:
              data.slotIntervalMinutes !== undefined
                ? { slotIntervalMinutes: data.slotIntervalMinutes }
                : {},
            create: {
              barbershopId: data.barbershopId,
              userId: id,
              ...(data.slotIntervalMinutes !== undefined
                ? { slotIntervalMinutes: data.slotIntervalMinutes }
                : {}),
            },
          });
          await seedWorkSchedules(tx, id, data.barbershopId);
        } else if (data.slotIntervalMinutes !== undefined && user.barbershopLinks.length === 1) {
          await tx.barbershopUser.update({
            where: { id: user.barbershopLinks[0].id },
            data: { slotIntervalMinutes: data.slotIntervalMinutes },
          });
        }

        return tx.user.findUniqueOrThrow({
          where: { id },
          select: {
            id: true,
            name: true,
            role: true,
            createdAt: true,
            deactivatedAt: true,
            credential: { select: { email: true } },
            barbershopLinks: { select: { barbershopId: true } },
          },
        });
      });
    } catch (err) {
      if (isForeignKeyViolation(err)) {
        throw new BadRequestException('Barbershop informada não existe.');
      }
      throw err;
    }
  }

  async deactivate(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new BadRequestException('Usuário não encontrado.');
    }

    const usuarioDesativado = await this.prisma.user.update({
      where: { id },
      data: { deactivatedAt: new Date() },
      select: {
        id: true,
        name: true,
        role: true,
        createdAt: true,
        deactivatedAt: true,
        credential: { select: { email: true } },
        barbershopLinks: { select: { barbershopId: true } },
      },
    });

    const mostRecentSession = await this.prisma.session.findFirst({
      where: { userId: id, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    if (mostRecentSession) {
      await this.prisma.session.update({
        where: { id: mostRecentSession.id },
        data: { deletedAt: new Date() },
      });
    }

    return usuarioDesativado;
  }

  async reactivate(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new BadRequestException('Usuário não encontrado.');
    }

    return this.prisma.user.update({
      where: { id },
      data: { deactivatedAt: null },
      select: {
        id: true,
        name: true,
        role: true,
        createdAt: true,
        deactivatedAt: true,
        credential: { select: { email: true } },
        barbershopLinks: { select: { barbershopId: true } },
      },
    });
  }
}
