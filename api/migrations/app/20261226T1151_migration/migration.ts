#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/89c915b579178173fe21f77cd5566dfd95dd234e1edf0a9a91f86942f08f3705/contract';
import startContract from '../../snapshots/89c915b579178173fe21f77cd5566dfd95dd234e1edf0a9a91f86942f08f3705/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/941e74ab26c17f4c67c5370bb35a50df871bad5ea8cec238cb21e82fb8b43927/contract';
import endContract from '../../snapshots/941e74ab26c17f4c67c5370bb35a50df871bad5ea8cec238cb21e82fb8b43927/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Service',
        column: col('barberId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Service',
        foreignKey: {
          name: 'Service_barberId_fkey',
          columns: ['barberId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
