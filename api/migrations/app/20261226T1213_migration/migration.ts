#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/3615f33e631fe604917d44b82ae54d1299167f5a0306fe2ed2fbafbca47d8aff/contract';
import endContract from '../../snapshots/3615f33e631fe604917d44b82ae54d1299167f5a0306fe2ed2fbafbca47d8aff/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/941e74ab26c17f4c67c5370bb35a50df871bad5ea8cec238cb21e82fb8b43927/contract';
import startContract from '../../snapshots/941e74ab26c17f4c67c5370bb35a50df871bad5ea8cec238cb21e82fb8b43927/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'Service',
        constraint: 'Service_barbershopId_fkey',
        kind: 'foreignKey',
      }),
      this.dropRlsPolicy({ schema: 'public', table: 'Service', policy: 'service_delete_own' }),
      this.dropRlsPolicy({ schema: 'public', table: 'Service', policy: 'service_insert_own' }),
      this.dropRlsPolicy({ schema: 'public', table: 'Service', policy: 'service_select_own' }),
      this.dropRlsPolicy({ schema: 'public', table: 'Service', policy: 'service_update_own' }),
      this.dropColumn({ schema: 'public', table: 'Service', column: 'barbershopId' }),
      this.setNotNull({ schema: 'public', table: 'Service', column: 'barberId' }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_delete_own' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'delete',
          roles: ['public'],
          using: sql`(app_has_permission('services.deleteown'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_insert_own' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'insert',
          roles: ['public'],
          withCheck: sql`(app_has_permission('services.createown'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_select_own' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`(app_has_permission('services.readown'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_update_own' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'update',
          roles: ['public'],
          using: sql`(app_has_permission('services.editown'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))`,
          withCheck: sql`(app_has_permission('services.editown'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))`,
          permissive: true,
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
