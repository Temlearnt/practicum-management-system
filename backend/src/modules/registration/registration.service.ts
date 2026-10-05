import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { AuditService } from '../audit/audit.service';
import { PracticumService } from '../practicum/practicum.service';
import { CreateRegistrationDto } from './dto/registration.dto';
import { RegistrationStatus, PracticumStatus } from '../../generated/prisma/enums';
import * as crypto from 'crypto';

@Injectable()
export class RegistrationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly blockchain: BlockchainService,
    private readonly audit: AuditService,
    private readonly practicumService: PracticumService,
  ) {}

  /**
   * FR-REG-01: Daftar praktikum
   * FR-REG-02: Validasi duplikat
   * FR-REG-03: Cek kuota
   */
  async register(dto: CreateRegistrationDto, userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User tidak ditemukan');

    const practicum = await this.prisma.practicum.findUnique({
      where: { id: dto.practicumId },
    });
    if (!practicum) throw new NotFoundException('Praktikum tidak ditemukan');
    if (practicum.status !== PracticumStatus.ACTIVE) {
      throw new BadRequestException('Praktikum tidak sedang buka pendaftaran');
    }

    // FR-REG-02: Cek duplikat
    const existing = await this.prisma.registration.findUnique({
      where: {
        practicumId_userId: { practicumId: dto.practicumId, userId },
      },
    });
    if (existing) {
      throw new ConflictException('Anda sudah terdaftar di praktikum ini');
    }

    // FR-REG-03: Cek kuota
    const currentCount = await this.practicumService.getRegistrationCount(
      dto.practicumId,
    );
    if (currentCount >= practicum.quota) {
      throw new BadRequestException('Kuota praktikum sudah penuh');
    }

    // FR-REG-04: Generate data hash for on-chain storage
    const dataToHash = JSON.stringify({
      userId,
      walletAddress: user.walletAddress,
      nim: user.nim,
      practicumId: dto.practicumId,
      timestamp: Date.now(),
    });
    const dataHash = '0x' + crypto.createHash('sha256').update(dataToHash).digest('hex');

    // Create registration in DB
    const registration = await this.prisma.registration.create({
      data: {
        practicumId: dto.practicumId,
        userId,
        status: RegistrationStatus.PENDING,
        dataHash,
      },
    });

    // Register on blockchain (async)
    if (user.walletAddress && user.nim) {
      this.blockchain
        .registerStudent(user.walletAddress, user.nim, dto.practicumId, dataHash)
        .then(async (txResult) => {
          await this.prisma.registration.update({
            where: { id: registration.id },
            data: {
              txHash: txResult.hash,
              blockNumber: txResult.blockNumber,
              onChainId: txResult.onChainId,
            },
          });
        })
        .catch((err) => console.error('Registration blockchain error:', err));
    }

    await this.audit.log({
      userId,
      action: 'REGISTER_PRACTICUM',
      entity: 'Registration',
      entityId: registration.id,
      details: { practicumId: dto.practicumId },
    });

    return registration;
  }

  /**
   * FR-REG-05: Lihat status pendaftaran
   */
  async findMyRegistrations(userId: string) {
    return this.prisma.registration.findMany({
      where: { userId },
      include: {
        practicum: {
          select: {
            id: true,
            code: true,
            name: true,
            fee: true,
            department: true,
            status: true,
          },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { registeredAt: 'desc' },
    });
  }

  /**
   * FR-REG-06: Approve pendaftaran (Admin)
   */
  async approveRegistration(registrationId: string, adminId: string) {
    const registration = await this.findRegistrationById(registrationId);

    if (registration.status !== RegistrationStatus.PENDING) {
      throw new BadRequestException(
        'Hanya pendaftaran dengan status PENDING yang bisa di-approve',
      );
    }

    const updated = await this.prisma.registration.update({
      where: { id: registrationId },
      data: {
        status: RegistrationStatus.APPROVED,
        approvedAt: new Date(),
      },
    });

    await this.audit.log({
      userId: adminId,
      action: 'APPROVE_REGISTRATION',
      entity: 'Registration',
      entityId: registrationId,
    });

    return updated;
  }

  /**
   * FR-REG-08: Batalkan pendaftaran (Mahasiswa, sebelum bayar)
   */
  async cancelRegistration(
    registrationId: string,
    userId: string,
    reason: string,
  ) {
    const registration = await this.findRegistrationById(registrationId);

    // Only owner can cancel
    if (registration.userId !== userId) {
      throw new ForbiddenException('Anda tidak memiliki izin membatalkan pendaftaran ini');
    }

    if (
      registration.status !== RegistrationStatus.PENDING &&
      registration.status !== RegistrationStatus.APPROVED
    ) {
      throw new BadRequestException(
        'Pendaftaran yang sudah dibayar tidak bisa dibatalkan langsung',
      );
    }

    const updated = await this.prisma.registration.update({
      where: { id: registrationId },
      data: {
        status: RegistrationStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });

    await this.audit.log({
      userId,
      action: 'CANCEL_REGISTRATION',
      entity: 'Registration',
      entityId: registrationId,
      details: { reason },
    });

    return updated;
  }

  /**
   * Get all registrations for a practicum (Admin)
   */
  async findByPracticum(practicumId: string) {
    return this.prisma.registration.findMany({
      where: { practicumId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            nim: true,
            email: true,
            walletAddress: true,
          },
        },
        payments: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { registeredAt: 'desc' },
    });
  }

  private async findRegistrationById(id: string) {
    const registration = await this.prisma.registration.findUnique({
      where: { id },
      include: { practicum: true },
    });

    if (!registration) {
      throw new NotFoundException(`Pendaftaran dengan ID '${id}' tidak ditemukan`);
    }

    return registration;
  }
}
