import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

function createMockPrisma(): PrismaClient {
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    count: async () => 0,
    create: async (d: any) => d?.data ?? {},
    update: async (d: any) => d?.data ?? {},
    upsert: async (d: any) => d?.create ?? {},
    delete: async () => ({}),
  };
  return new Proxy({} as PrismaClient, {
    get: (_target, prop) => {
      if (prop === '$connect' || prop === '$disconnect') {
        return async () => {};
      }
      return noOp;
    },
  });
}

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly client: PrismaClient;
  private readonly isMock: boolean;

  [key: string]: any;

  constructor(private configService: ConfigService) {
    const dbUrl = configService.get<string>('DATABASE_URL') || process.env.DATABASE_URL;
    let instance: PrismaClient | null = null;
    if (dbUrl) {
      try {
        instance = new PrismaClient({ adapter: new PrismaPg({ connectionString: dbUrl }) });
      } catch (err) {
        this.logger.warn('[AI Studio] Database initialization failed — using mock Prisma client');
      }
    } else {
      this.logger.warn('[AI Studio] DATABASE_URL not set — using mock Prisma client');
    }

    this.isMock = !instance;
    this.client = instance ?? createMockPrisma();

    return new Proxy(this, {
      get: (target, prop, receiver) => {
        if (prop in target) {
          return Reflect.get(target, prop, receiver);
        }
        return (target.client as any)[prop];
      },
    });
  }

  async onModuleInit() {
    if (!this.isMock) {
      try {
        await this.client.$connect();
      } catch {
        this.logger.warn('[AI Studio] Database not reachable — continuing with mock fallback');
      }
    }
  }

  async onModuleDestroy() {
    if (!this.isMock) {
      await this.client.$disconnect().catch(() => {});
    }
  }
}
