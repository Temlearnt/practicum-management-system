import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { PqcService } from '../pqc/pqc.service';
import { CertificateStatus } from '../../generated/prisma/enums';

@Injectable()
export class CertificateService {
  constructor(
    private prisma: PrismaService,
    private blockchainService: BlockchainService,
    private pqcService: PqcService,
  ) {}

  async issueCertificate(practicumId: string, userId: string) {
    const practicum = await this.prisma.practicum.findUnique({
      where: { id: practicumId },
    });
    if (!practicum) throw new NotFoundException('Practicum not found');

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) throw new NotFoundException('User not found');

    const grade = await this.prisma.grade.findFirst({
      where: {
        userId,
        registration: { practicumId },
      },
    });
    if (!grade || !grade.isPassed) {
      throw new BadRequestException('Student has not passed this practicum');
    }

    const metadataIpfsHash = `ipfs://bafybeicertificate${Date.now()}`;
    const metadataUrl = `https://gateway.pinata.cloud/ipfs/bafybeicertificate${Date.now()}`;

    const certificate = await this.prisma.certificate.upsert({
      where: {
        practicumId_userId: {
          practicumId,
          userId,
        },
      },
      create: {
        practicumId,
        userId,
        finalScore: grade.finalScore || 0,
        letterGrade: grade.letterGrade || 'A',
        metadataIpfsHash,
        metadataUrl,
        status: CertificateStatus.VALID,
      },
      update: {
        finalScore: grade.finalScore || 0,
        letterGrade: grade.letterGrade || 'A',
        status: CertificateStatus.VALID,
      },
    });

    const payload = JSON.stringify({
      id: certificate.id,
      practicumCode: practicum.code,
      studentNim: user.nim || user.id,
      finalScore: certificate.finalScore,
      letterGrade: certificate.letterGrade,
      status: certificate.status,
    });
    const pqcProof = await this.pqcService.signPayload(payload);

    return {
      ...certificate,
      pqcProof,
    };
  }

  async verifyCertificate(tokenId: string) {
    const cert = await this.prisma.certificate.findFirst({
      where: { id: tokenId },
      include: {
        practicum: true,
        student: { select: { id: true, name: true, nim: true, walletAddress: true } },
      },
    });
    if (!cert) throw new NotFoundException('Certificate not found');

    const payload = JSON.stringify({
      id: cert.id,
      practicumCode: cert.practicum.code,
      studentNim: cert.student.nim || cert.student.id,
      finalScore: cert.finalScore,
      letterGrade: cert.letterGrade,
      status: cert.status,
    });
    const pqcProof = await this.pqcService.signPayload(payload);

    return {
      ...cert,
      pqcProof,
    };
  }
}
