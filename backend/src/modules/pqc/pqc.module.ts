import { Global, Module } from '@nestjs/common';
import { PqcService } from './pqc.service';

@Global()
@Module({
  providers: [PqcService],
  exports: [PqcService],
})
export class PqcModule {}
