import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(private configService: ConfigService) {
    const dbUrl = configService.get<string>('DATABASE_URL') || process.env.DATABASE_URL;
    if (!dbUrl) {
      throw new Error('DATABASE_URL is required to initialize Prisma');
    }

    super({ adapter: new PrismaPg({ connectionString: dbUrl }) });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
