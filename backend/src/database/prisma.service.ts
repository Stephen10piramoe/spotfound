
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      throw new Error('DATABASE_URL is not configured.');
    }

    const connection = new URL(databaseUrl);

    if (connection.protocol !== 'mysql:') {
      throw new Error('DATABASE_URL must use the mysql protocol.');
    }

    const adapter = new PrismaMariaDb({
      host: connection.hostname,
      port: Number(connection.port || 3306),
      user: decodeURIComponent(connection.username),
      password: decodeURIComponent(connection.password),
      database: connection.pathname.replace(/^\//, ''),
      connectionLimit: 5,
    });

    super({ adapter });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    console.log('SpotFound database connected successfully.');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    console.log('SpotFound database connection closed.');
  }
}
