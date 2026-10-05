import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AttendanceStatus } from '../../generated/prisma/enums';
import { randomBytes } from 'crypto';

@Injectable()
export class AttendanceService {
  constructor(private prisma: PrismaService) {}

  async generateQR(sessionId: string, createdBy: string, validMinutes = 30) {
    const session = await this.prisma.practicumSession.findUnique({
      where: { id: sessionId },
    });
    if (!session) throw new NotFoundException('Session not found');

    const token = randomBytes(24).toString('hex');
    const expiredAt = new Date(Date.now() + validMinutes * 60 * 1000);

    return this.prisma.attendanceQR.create({
      data: {
        sessionId,
        qrCode: `SIPRAM-ATT-${token}`,
        token,
        expiredAt,
        createdBy,
      },
    });
  }

  async scanQR(token: string, userId: string) {
    const qr = await this.prisma.attendanceQR.findUnique({
      where: { token },
      include: { session: true },
    });
    if (!qr) throw new NotFoundException('QR Code not found');
    if (new Date() > qr.expiredAt) throw new BadRequestException('QR Code expired');

    // Check if already attended
    const existing = await this.prisma.attendance.findUnique({
      where: {
        sessionId_userId: {
          sessionId: qr.sessionId,
          userId,
        },
      },
    });
    if (existing) throw new BadRequestException('Already recorded attendance');

    return this.prisma.attendance.create({
      data: {
        sessionId: qr.sessionId,
        userId,
        qrId: qr.id,
        status: AttendanceStatus.PRESENT,
      },
    });
  }

  async getSessionAttendance(sessionId: string) {
    return this.prisma.attendance.findMany({
      where: { sessionId },
      include: {
        user: { select: { id: true, name: true, nim: true, role: true } },
      },
      orderBy: { attendedAt: 'asc' },
    });
  }
}
