import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { GradeService } from './grade.service';

@ApiTags('Grades')
@Controller('grades')
export class GradeController {
  constructor(private readonly gradeService: GradeService) {}

  @Post('submit')
  @ApiOperation({ summary: 'Submit student practicum grade' })
  submitGrade(
    @Body('registrationId') registrationId: string,
    @Body('giverId') giverId: string,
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
