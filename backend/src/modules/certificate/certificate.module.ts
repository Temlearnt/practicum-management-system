import { Module } from '@nestjs/common';
import { CertificateService } from './certificate.service';
import { CertificateController } from './certificate.controller';
import { BlockchainModule } from '../blockchain/blockchain.module';
import { PqcModule } from '../pqc/pqc.module';

@Module({
  imports: [BlockchainModule, PqcModule],
  controllers: [CertificateController],
  providers: [CertificateService],
  exports: [CertificateService],
})
export class CertificateModule {}
