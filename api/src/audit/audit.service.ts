import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { withAuditContext } from './with-audit-context.js';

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

  recordService(userId: string, action: AuditAction, service: RecordWithId, permissions: string[]) {
    return this.save('Service', action, userId, service, permissions);
  }

  recordWorkSchedule(
    userId: string,
    action: AuditAction,
    schedule: RecordWithId,
    permissions: string[],
  ) {
    return this.save('WorkSchedule', action, userId, schedule, permissions);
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

      // createMany em vez de create: create() sempre faz RETURNING, e o
      // Postgres aplica a policy de SELECT da tabela sobre a linha retornada
      // de um INSERT ... RETURNING. Como a maioria dos chamadores (ex.
      // barbeiro) não tem 'audit.read', isso violava a RLS mesmo com o
      // INSERT liberado. createMany não retorna a linha, então não aciona
      // essa checagem.
      await withAuditContext(this.prisma, permissions, (tx) =>
        tx.auditLog.createMany({
          data: [
            {
              entity,
              action,
              userEmail: credential?.email ?? 'unknown',
              entityId: record.id,
              payload: record as Prisma.InputJsonValue,
            },
          ],
        }),
      );
    } catch (err) {
      this.logger.error('Falha ao registrar auditoria', err as Error);
    }
  }

  findAll(filters: { entity?: string; userEmail?: string }, permissions: string[]) {
    return withAuditContext(this.prisma, permissions, (tx) =>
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
