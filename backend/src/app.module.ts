import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './modules/auth/auth.module';
import { PracticumModule } from './modules/practicum/practicum.module';
import { RegistrationModule } from './modules/registration/registration.module';
import { PaymentModule } from './modules/payment/payment.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { GradeModule } from './modules/grade/grade.module';
import { CertificateModule } from './modules/certificate/certificate.module';
import { AuditModule } from './modules/audit/audit.module';
import { PrismaModule } from './prisma/prisma.module';
import { BlockchainModule } from './modules/blockchain/blockchain.module';
import { PqcModule } from './modules/pqc/pqc.module';

import * as path from 'path';

@Module({
  imports: [
    // Config
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        path.resolve(process.cwd(), '../.env'),
        path.resolve(process.cwd(), '.env'),
        '.env',
      ],
    }),

    // Rate limiting
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: config.get<number>('THROTTLE_TTL', 60) * 1000,
          limit: config.get<number>('THROTTLE_LIMIT', 100),
        },
      ],
    }),

    // Core modules
    PrismaModule,
    BlockchainModule,
    PqcModule,

    // Feature modules
    AuthModule,
    PracticumModule,
    RegistrationModule,
    PaymentModule,
    AttendanceModule,
    GradeModule,
    CertificateModule,
    AuditModule,
  ],
})
export class AppModule {}
