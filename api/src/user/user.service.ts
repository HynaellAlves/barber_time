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
}

interface UpdateUserInput {
  name?: string;
  email?: string;
  role?: string;
  barbershopId?: string;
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

    const passwordHash = await argon2.hash(data.password);

    try {
      return await withUserContext(this.prisma, permissions, async (tx) => {
        const user = await tx.orm.public.User.create({
          name: data.name,
          role: data.role,
          credential: (credential) => credential.create({ email: data.email, password: passwordHash }),
        });

        if (data.role === 'BARBER' && data.barbershopId) {
          await tx.orm.public.BarbershopUser.create({
            userId: user.id,
            barbershopId: data.barbershopId,
          });
          await seedWorkSchedules(tx, user.id, data.barbershopId);
        }

        const profile = await tx.orm.public.Profile.where({ role: data.role }).first();
        if (profile) {
          await assignHomePermission(tx, profile.id, data.role);
        }

        return tx.orm.public.User.where({ id: user.id })
          .select('id', 'name', 'role', 'createdAt')
          .include('credential', (c) => c.select('email'))
          .include('barbershopUsers', (b) => b.select('barbershopId'))
          .firstOrThrow();
      });
    } catch (err) {
      if (isForeignKeyViolation(err)) {
        throw new BadRequestException('Barbershop informada não existe.');
      }
      throw err;
    }
  }

  findAll() {
    return this.prisma.db.orm.public.User.select('id', 'name', 'role', 'createdAt', 'deactivatedAt')
      .include('credential', (c) => c.select('email'))
      .include('barbershopUsers', (b) => b.select('barbershopId'))
      .all();
  }

  async update(id: string, data: UpdateUserInput, permissions: string[]) {
    const user = await this.prisma.db.orm.public.User.where({ id })
      .include('barbershopUsers')
      .first();
    if (!user) {
      throw new BadRequestException('Usuário não encontrado.');
    }

    const roleFinal = data.role ?? user.role;
    const temVinculoExistente = user.barbershopUsers.length > 0;

    if (roleFinal === 'ADMIN' && data.barbershopId) {
      throw new BadRequestException('Usuários ADMIN não podem ser vinculados a uma barbershop.');
    }

    if (roleFinal === 'BARBER' && !data.barbershopId && !temVinculoExistente) {
      throw new BadRequestException('barbershopId é obrigatório para usuários do tipo BARBER.');
    }

    if (data.barbershopId && roleFinal !== 'BARBER') {
      throw new BadRequestException('Apenas usuários BARBER podem ser vinculados a uma barbershop.');
    }

    try {
      return await withUserContext(this.prisma, permissions, async (tx) => {
        if (data.name || data.role) {
          await tx.orm.public.User.where({ id }).updateFirst({
            ...(data.name ? { name: data.name } : {}),
            ...(data.role ? { role: data.role } : {}),
          });
        }

        if (data.email) {
          await tx.orm.public.Credential.where({ userId: id }).updateFirst({ email: data.email });
        }

        if (data.role && roleFinal !== 'BARBER') {
          await tx.orm.public.BarbershopUser.where({ userId: id }).deleteAll();
        }

        if (data.barbershopId) {
          await tx.orm.public.BarbershopUser.upsert({
            create: { barbershopId: data.barbershopId, userId: id },
            update: {},
            conflictOn: ['barbershopId', 'userId'],
          });
          await seedWorkSchedules(tx, id, data.barbershopId);
        }

        return tx.orm.public.User.where({ id })
          .select('id', 'name', 'role', 'createdAt', 'deactivatedAt')
          .include('credential', (c) => c.select('email'))
          .include('barbershopUsers', (b) => b.select('barbershopId'))
          .firstOrThrow();
      });
    } catch (err) {
      if (isForeignKeyViolation(err)) {
        throw new BadRequestException('Barbershop informada não existe.');
      }
      throw err;
    }
  }

  async deactivate(id: string) {
    const user = await this.prisma.db.orm.public.User.where({ id }).first();
    if (!user) {
      throw new BadRequestException('Usuário não encontrado.');
    }

    await this.prisma.db.orm.public.User.where({ id }).updateFirst({ deactivatedAt: new Date() });
    const usuarioDesativado = await this.prisma.db.orm.public.User.where({ id })
      .select('id', 'name', 'role', 'createdAt', 'deactivatedAt')
      .include('credential', (c) => c.select('email'))
      .include('barbershopUsers', (b) => b.select('barbershopId'))
      .firstOrThrow();

    const mostRecentSession = await this.prisma.db.orm.public.Session.where({ userId: id, deletedAt: null })
      .orderBy((s) => s.createdAt.desc())
      .first();

    if (mostRecentSession) {
      await this.prisma.db.orm.public.Session.where({ id: mostRecentSession.id }).updateFirst({
        deletedAt: new Date(),
      });
    }

    return usuarioDesativado;
  }

  async reactivate(id: string) {
    const user = await this.prisma.db.orm.public.User.where({ id }).first();
    if (!user) {
      throw new BadRequestException('Usuário não encontrado.');
    }

    await this.prisma.db.orm.public.User.where({ id }).updateFirst({ deactivatedAt: null });
    return this.prisma.db.orm.public.User.where({ id })
      .select('id', 'name', 'role', 'createdAt', 'deactivatedAt')
      .include('credential', (c) => c.select('email'))
      .include('barbershopUsers', (b) => b.select('barbershopId'))
      .firstOrThrow();
  }
}
