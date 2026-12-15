import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { CertificateService } from './certificate.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../../generated/prisma/enums';

@ApiTags('Certificates')
@Controller('certificates')
export class CertificateController {
  constructor(private readonly certificateService: CertificateService) {}

  @Post('issue')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KEPALA_LAB, Role.DOSEN)
  @ApiOperation({ summary: 'Issue PQC + SBT certificate to passing student' })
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
