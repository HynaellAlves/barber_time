#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/89c915b579178173fe21f77cd5566dfd95dd234e1edf0a9a91f86942f08f3705/contract';
import endContract from '../../snapshots/89c915b579178173fe21f77cd5566dfd95dd234e1edf0a9a91f86942f08f3705/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/8d5b51e1c86f015cc44af2943a42d02ecbfc782f36f19dfbe9a01fba598a76aa/contract';
import startContract from '../../snapshots/8d5b51e1c86f015cc44af2943a42d02ecbfc782f36f19dfbe9a01fba598a76aa/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropRlsPolicy({ schema: 'public', table: 'Service', policy: 'service_select_public' }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_select_public' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`(("deactivatedAt" IS NULL) AND (current_setting('app.public_booking'::text, true) = 'true'::text))`,
          permissive: true,
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
