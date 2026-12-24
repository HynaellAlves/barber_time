import { Injectable, OnModuleDestroy } from '@nestjs/common';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '../../prisma/contract.json' with { type: 'json' };
import type { Contract } from './types.js';

@Injectable()
export class PrismaService implements OnModuleDestroy {
  readonly db = postgres({
    contract: contractFromJson<Contract>(contractJson),
    url: process.env.DATABASE_URL_APP,
  });

  async onModuleDestroy() {
    await this.db.close();
  }
}
