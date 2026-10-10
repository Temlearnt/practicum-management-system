import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CertificateService } from './certificate.service';

@ApiTags('Certificates')
@Controller('certificates')
export class CertificateController {
  constructor(private readonly certificateService: CertificateService) {}

  @Post('issue')
  @ApiOperation({ summary: 'Issue SBT certificate to passing student' })
  issueCertificate(
    @Body('practicumId') practicumId: string,
    @Body('userId') userId: string,
  ) {
    return this.certificateService.issueCertificate(practicumId, userId);
  }

  @Get('verify/:tokenId')
  @ApiOperation({ summary: 'Verify certificate publicly' })
  verifyCertificate(@Param('tokenId') tokenId: string) {
    return this.certificateService.verifyCertificate(tokenId);
  }
}
