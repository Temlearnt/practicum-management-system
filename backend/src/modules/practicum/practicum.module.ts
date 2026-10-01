import { Module } from '@nestjs/common';
import { PracticumService } from './practicum.service';
import { PracticumController } from './practicum.controller';
import { BlockchainModule } from '../blockchain/blockchain.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [BlockchainModule, AuditModule],
  controllers: [PracticumController],
  providers: [PracticumService],
  exports: [PracticumService],
})
export class PracticumModule {}
