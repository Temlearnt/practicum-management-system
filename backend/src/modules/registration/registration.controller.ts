import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { RegistrationService } from './registration.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import {
  CreateRegistrationDto,
  CancelRegistrationDto,
} from './dto/registration.dto';
import { Role } from '../../generated/prisma/enums';

@ApiTags('Registrations')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('registrations')
export class RegistrationController {
  constructor(private readonly registrationService: RegistrationService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.MAHASISWA)
  @ApiOperation({ summary: 'Daftar praktikum (FR-REG-01)' })
  @ApiResponse({ status: 201, description: 'Pendaftaran berhasil' })
  @ApiResponse({ status: 409, description: 'Sudah terdaftar' })
  @ApiResponse({ status: 400, description: 'Kuota penuh atau status tidak valid' })
  register(
    @Body() dto: CreateRegistrationDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.registrationService.register(dto, userId);
  }

  @Get('my')
  @ApiOperation({ summary: 'Lihat pendaftaran saya (FR-REG-05)' })
  findMyRegistrations(@CurrentUser('id') userId: string) {
    return this.registrationService.findMyRegistrations(userId);
  }

  @Get('practicum/:practicumId')
  @UseGuards(RolesGuard)
  @Roles(Role.KEPALA_LAB, Role.DOSEN, Role.ASISTEN_LAB)
  @ApiOperation({ summary: 'Lihat semua pendaftaran untuk praktikum (Admin)' })
  findByPracticum(@Param('practicumId') practicumId: string) {
    return this.registrationService.findByPracticum(practicumId);
  }

  @Patch(':id/approve')
  @UseGuards(RolesGuard)
  @Roles(Role.KEPALA_LAB, Role.DOSEN)
  @ApiOperation({ summary: 'Approve pendaftaran (FR-REG-06)' })
  approve(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.registrationService.approveRegistration(id, adminId);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Batalkan pendaftaran (FR-REG-08)' })
  cancel(
    @Param('id') id: string,
    @Body() dto: CancelRegistrationDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.registrationService.cancelRegistration(id, userId, dto.reason);
  }
}
