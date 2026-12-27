#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/be745242e915c56d40744aae251ffd6ead922af86173516d4c2dc0ce381e9900/contract';
import startContract from '../../snapshots/be745242e915c56d40744aae251ffd6ead922af86173516d4c2dc0ce381e9900/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/cbd82d436d7e21433c0b5d0e3cb32e2ae4ac8cc069fd3140ca69cdc01eae1ff8/contract';
import endContract from '../../snapshots/cbd82d436d7e21433c0b5d0e3cb32e2ae4ac8cc069fd3140ca69cdc01eae1ff8/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      ...this.renameColumn({ schema: 'public', table: 'Profile', column: 'role', to: 'code' }),
      this.dropIndex({ schema: 'public', table: 'Profile', index: 'Profile_role_key' }),
      this.addColumn({
        schema: 'public',
        table: 'Profile',
        column: col('name', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      rawSql({
        id: 'data.backfill-profile-name',
        label: 'Preenche Profile.name a partir de Profile.code',
        operationClass: 'data',
        target: { id: 'postgres' },
        precheck: [],
        execute: [
          {
            description: 'preenche o nome em portugues dos profiles ja existentes, a partir do code',
            sql: `UPDATE "public"."Profile" SET "name" = CASE "code"
  WHEN 'ADMIN' THEN 'Administrador'
  WHEN 'BARBER' THEN 'Barbeiro'
  ELSE "code"
END`,
          },
        ],
        postcheck: [],
      }),
      this.setNotNull({ schema: 'public', table: 'Profile', column: 'name' }),
      this.createIndex({
        schema: 'public',
        table: 'Profile',
        index: 'Profile_code_key',
        columns: ['code'],
        extras: { unique: true },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
