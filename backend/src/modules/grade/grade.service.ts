import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { GradeStatus } from '../../generated/prisma/enums';

@Injectable()
export class GradeService {
  constructor(
    private prisma: PrismaService,
    private blockchainService: BlockchainService,
  ) {}

  calculateFinalGrade(pretest: number, report: number, exam: number) {
    const finalScore = pretest * 0.2 + report * 0.4 + exam * 0.4;
    let letterGrade = 'E';
    let isPassed = false;

    if (finalScore >= 80) {
      letterGrade = 'A';
      isPassed = true;
    } else if (finalScore >= 70) {
      letterGrade = 'B';
      isPassed = true;
    } else if (finalScore >= 60) {
      letterGrade = 'C';
      isPassed = true;
    } else if (finalScore >= 50) {
      letterGrade = 'D';
      isPassed = false;
    }

    return { finalScore, letterGrade, isPassed };
  }

  async submitGrade(
    registrationId: string,
    giverId: string,
    pretestScore: number,
    reportScore: number,
    examScore: number,
    feedbackUrl?: string,
  ) {
    const reg = await this.prisma.registration.findUnique({
      where: { id: registrationId },
      include: { user: true, practicum: true },
    });
    if (!reg) throw new NotFoundException('Registration not found');

    const { finalScore, letterGrade, isPassed } = this.calculateFinalGrade(
      pretestScore,
      reportScore,
      examScore,
    );

    // Save off-chain first
    const grade = await this.prisma.grade.upsert({
      where: { registrationId },
      create: {
        registrationId,
        userId: reg.userId,
        giverId,
        pretestScore,
        reportScore,
        examScore,
        finalScore,
        letterGrade,
        isPassed,
        feedbackUrl,
        status: GradeStatus.PUBLISHED,
      },
      update: {
        pretestScore,
        reportScore,
        examScore,
        finalScore,
        letterGrade,
        isPassed,
        feedbackUrl,
        status: GradeStatus.PUBLISHED,
      },
    });

    return grade;
  }

  async getGradeByRegistration(registrationId: string) {
    const grade = await this.prisma.grade.findUnique({
      where: { registrationId },
      include: { student: true, giver: true },
    });
    if (!grade) throw new NotFoundException('Grade not found');
    return grade;
  }
}
