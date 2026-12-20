import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { withPermissions } from '../prisma/with-permissions.js';

export type AuditAction =
  | 'CREATE'
  | 'EDIT'
  | 'DELETE'
  | 'REACTIVATE'
  | 'DEACTIVATE'
  | 'ASSIGN_PERMISSION'
  | 'REVOKE_PERMISSION';

type RecordWithId = { id: string } & Record<string, unknown>;

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  recordBarbershop(userId: string, action: AuditAction, barbershop: RecordWithId, permissions: string[]) {
    return this.save('Barbershop', action, userId, barbershop, permissions);
  }

  recordProfile(userId: string, action: AuditAction, profile: RecordWithId, permissions: string[]) {
    return this.save('Profile', action, userId, profile, permissions);
  }

  recordProfilePermission(
    userId: string,
    action: AuditAction,
    link: RecordWithId,
    permissions: string[],
  ) {
    return this.save('ProfilePermission', action, userId, link, permissions);
  }

  recordUser(userId: string, action: AuditAction, user: RecordWithId, permissions: string[]) {
    return this.save('User', action, userId, user, permissions);
  }

  private async save(
    entity: string,
    action: AuditAction,
    userId: string,
    record: RecordWithId,
    permissions: string[],
  ) {
    try {
      const credential = await this.prisma.credential.findUnique({
        where: { userId },
        select: { email: true },
      });

      await withPermissions(this.prisma, permissions, (tx) =>
        tx.auditLog.create({
          data: {
            entity,
            action,
            userEmail: credential?.email ?? 'unknown',
            entityId: record.id,
            payload: record as Prisma.InputJsonValue,
          },
        }),
      );
    } catch (err) {
      this.logger.error('Falha ao registrar auditoria', err as Error);
    }
  }

  findAll(filters: { entity?: string; userEmail?: string }, permissions: string[]) {
    return withPermissions(this.prisma, permissions, (tx) =>
      tx.auditLog.findMany({
        where: {
          ...(filters.entity ? { entity: filters.entity } : {}),
          ...(filters.userEmail ? { userEmail: filters.userEmail } : {}),
        },
        orderBy: { createdAt: 'desc' },
      }),
    );
  }
}
