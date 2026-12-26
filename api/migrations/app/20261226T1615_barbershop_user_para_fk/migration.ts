#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/af7b29f412bfaa564df86d7dd1d0f669606b8a3231dd0f52f1a93dcaffc2235e/contract';
import startContract from '../../snapshots/af7b29f412bfaa564df86d7dd1d0f669606b8a3231dd0f52f1a93dcaffc2235e/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/be745242e915c56d40744aae251ffd6ead922af86173516d4c2dc0ce381e9900/contract';
import endContract from '../../snapshots/be745242e915c56d40744aae251ffd6ead922af86173516d4c2dc0ce381e9900/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, rawSql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('barbershopId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'User',
        index: 'User_barbershopId_idx_a24954f2',
        columns: ['barbershopId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'User',
        foreignKey: {
          name: 'User_barbershopId_fkey',
          columns: ['barbershopId'],
          references: { schema: 'public', table: 'Barbershop', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      rawSql({
        id: 'data.copy-barbershop-user-to-user',
        label: 'Copia o vinculo de BarbershopUser para User.barbershopId',
        operationClass: 'data',
        target: { id: 'postgres' },
        precheck: [],
        execute: [
          {
            description: 'copia barbershopId de BarbershopUser para User antes do drop da tabela',
            sql: `UPDATE "public"."User" u
SET "barbershopId" = bu."barbershopId"
FROM "public"."BarbershopUser" bu
WHERE bu."userId" = u.id`,
          },
        ],
        postcheck: [],
      }),
      this.dropTable({ schema: 'public', table: 'BarbershopUser' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
