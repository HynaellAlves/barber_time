#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/61e3c1c36169f2b4fb7cd764028f370bae81e1c2b47f594b7cc9805afad532dc/contract';
import startContract from '../../snapshots/61e3c1c36169f2b4fb7cd764028f370bae81e1c2b47f594b7cc9805afad532dc/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/a8337b0811fa273590301a8391eac8346f3d70c52053a566df86f0318dafa84b/contract';
import endContract from '../../snapshots/a8337b0811fa273590301a8391eac8346f3d70c52053a566df86f0318dafa84b/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'AppointmentService',
        constraint: 'AppointmentService_serviceId_fkey',
        kind: 'foreignKey',
      }),
      this.addColumn({
        schema: 'public',
        table: 'AppointmentService',
        column: col('durationMinutes', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'AppointmentService',
        column: col('name', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'AppointmentService',
        column: col('paymentMethod', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.dropNotNull({ schema: 'public', table: 'AppointmentService', column: 'serviceId' }),
      this.addForeignKey({
        schema: 'public',
        table: 'AppointmentService',
        foreignKey: {
          name: 'AppointmentService_serviceId_fkey',
          columns: ['serviceId'],
          references: { schema: 'public', table: 'Service', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_delete_all' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'delete',
          roles: ['public'],
          using: sql`app_has_permission('services.deleteall'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_delete_own' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'delete',
          roles: ['public'],
          using: sql`
        (app_has_permission('services.deleteown'::text) AND (EXISTS ( SELECT 1
           FROM "BarbershopUser" bu
          WHERE ((bu."barbershopId" = "Service"."barbershopId") AND (bu."userId" = current_setting('app.user_id'::text, true))))))
      `,
          permissive: true,
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
