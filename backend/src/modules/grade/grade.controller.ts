import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { GradeService } from './grade.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '../../generated/prisma/enums';

@ApiTags('Grades')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('grades')
export class GradeController {
  constructor(private readonly gradeService: GradeService) {}

  @Post('submit')
  @UseGuards(RolesGuard)
  @Roles(Role.DOSEN, Role.KEPALA_LAB)
  @ApiOperation({ summary: 'Submit student practicum grade' })
  submitGrade(
    @Body('registrationId') registrationId: string,
    @CurrentUser('id') giverId: string,
    @Body('pretestScore') pretestScore: number,
    @Body('reportScore') reportScore: number,
    @Body('examScore') examScore: number,
    @Body('feedbackUrl') feedbackUrl?: string,
  ) {
    return this.gradeService.submitGrade(
      registrationId,
      giverId,
      pretestScore,
      reportScore,
      examScore,
      feedbackUrl,
    );
  }

  @Get('registration/:registrationId')
  @ApiOperation({ summary: 'Get grade for registration' })
  getGrade(@Param('registrationId') registrationId: string) {
    return this.gradeService.getGradeByRegistration(registrationId);
  }
}
