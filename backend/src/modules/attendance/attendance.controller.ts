import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '../../generated/prisma/enums';

@ApiTags('Attendance')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('generate-qr/:sessionId')
  @UseGuards(RolesGuard)
  @Roles(Role.ASISTEN_LAB, Role.DOSEN, Role.KEPALA_LAB)
  @ApiOperation({ summary: 'Generate QR attendance token for a session' })
  generateQR(
    @Param('sessionId') sessionId: string,
    @CurrentUser('id') staffId: string,
    @Body('validMinutes') validMinutes?: number,
  ) {
    return this.attendanceService.generateQR(sessionId, staffId, validMinutes || 30);
  }

  @Post('scan')
  @UseGuards(RolesGuard)
  @Roles(Role.MAHASISWA)
  @ApiOperation({ summary: 'Student scans attendance QR token' })
  scanQR(
    @Body('token') token: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.attendanceService.scanQR(token, userId);
  }

  @Get('session/:sessionId')
  @UseGuards(RolesGuard)
  @Roles(Role.ASISTEN_LAB, Role.DOSEN, Role.KEPALA_LAB)
  @ApiOperation({ summary: 'Get session attendance list' })
  getSessionAttendance(@Param('sessionId') sessionId: string) {
    return this.attendanceService.getSessionAttendance(sessionId);
  }
}
