import { Controller, Post, Get, Body, Param, Request } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';

@ApiTags('Attendance')
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('generate-qr/:sessionId')
  @ApiOperation({ summary: 'Generate QR attendance token for a session' })
  generateQR(@Param('sessionId') sessionId: string, @Body('validMinutes') validMinutes?: number) {
    return this.attendanceService.generateQR(sessionId, 'admin', validMinutes || 30);
  }

  @Post('scan')
  @ApiOperation({ summary: 'Student scans attendance QR token' })
  scanQR(@Body('token') token: string, @Body('userId') userId: string) {
    return this.attendanceService.scanQR(token, userId);
  }

  @Get('session/:sessionId')
  @ApiOperation({ summary: 'Get session attendance list' })
  getSessionAttendance(@Param('sessionId') sessionId: string) {
    return this.attendanceService.getSessionAttendance(sessionId);
  }
}
