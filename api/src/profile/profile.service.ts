import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const [profiles, catalog] = await Promise.all([
      this.prisma.profile.findMany({
        include: {
          permissions: {
            where: { deletedAt: null, permission: { key: { not: { startsWith: 'home.' } } } },
            select: { permission: { select: { id: true, key: true } } },
          },
        },
      }),
      this.prisma.permission.findMany({
        where: { key: { not: { startsWith: 'home.' } } },
        select: { id: true, key: true, description: true },
      }),
    ]);

    return { profiles, catalog };
  }

  async assign(profileId: string, permissionId: string) {
    return this.prisma.profilePermission.upsert({
      where: { profileId_permissionId: { profileId, permissionId } },
      update: { deletedAt: null },
      create: { profileId, permissionId },
    });
  }

  create(data: { name: string; description: string }) {
    const role = data.name.trim().toUpperCase().replace(/\s+/g, '_');

    return this.prisma.profile.create({
      data: { role, description: data.description },
    });
  }

  async revoke(profileId: string, permissionId: string) {
    return this.prisma.profilePermission.update({
      where: { profileId_permissionId: { profileId, permissionId } },
      data: { deletedAt: new Date() },
    });
  }
}
