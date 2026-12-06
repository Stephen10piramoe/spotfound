import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit(): Promise<void> {
    await this.$connect();
    console.log('SpotFound database connected successfully.');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    console.log('SpotFound database connection closed.');
  }
}
