import { Injectable, NotFoundException } from '@nestjs/common';
import { not } from '@prisma/orm-postgres/orm-client';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const [profiles, catalog] = await Promise.all([
      this.prisma.db.orm.public.Profile.include('profilePermissions', (p) =>
        p
          .where((pp, { fns }) =>
            fns.and(
              pp.deletedAt.eq(null),
              pp.permission.some((perm) => not(perm.key.like('home.%'))),
            ),
          )
          .include('permission', (pm) => pm.select('id', 'key')),
      ).all(),
      this.prisma.db.orm.public.Permission.where((perm) => not(perm.key.like('home.%')))
        .select('id', 'key', 'description')
        .all(),
    ]);

    return { profiles, catalog };
  }

  async assign(profileId: string, permissionId: string) {
    return this.prisma.db.orm.public.ProfilePermission.upsert({
      create: { profileId, permissionId },
      update: { deletedAt: null },
      conflictOn: ['profileId', 'permissionId'],
    });
  }

  create(data: { name: string; description: string }) {
    const role = data.name.trim().toUpperCase().replace(/\s+/g, '_');

    return this.prisma.db.orm.public.Profile.create({ role, description: data.description });
  }

  async revoke(profileId: string, permissionId: string) {
    const result = await this.prisma.db.orm.public.ProfilePermission.where({
      profileId,
      permissionId,
    }).updateFirst({ deletedAt: new Date() });
    if (!result) {
      throw new NotFoundException('Vínculo de permissão não encontrado.');
    }
    return result;
  }
}
