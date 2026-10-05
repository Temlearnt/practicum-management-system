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
import {
  CreatePracticumDto,
  UpdatePracticumDto,
  CreateSessionDto,
  UploadModuleDto,
  AssignLecturerDto,
  AssignAssistantDto,
} from './dto/practicum.dto';
import { PracticumStatus, Role } from '../../generated/prisma/enums';

@Injectable()
export class PracticumService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly blockchain: BlockchainService,
    private readonly audit: AuditService,
  ) {}

  /**
   * FR-PRAC-01: Buat praktikum baru
   */
  async createPracticum(dto: CreatePracticumDto, userId: string) {
    // Check code uniqueness
    const existing = await this.prisma.practicum.findUnique({
      where: { code: dto.code },
    });
    if (existing) {
      throw new ConflictException(`Kode praktikum '${dto.code}' sudah digunakan`);
    }

    // Validate weights sum to 1
    const totalWeight =
      (dto.pretestWeight ?? 0.2) +
      (dto.reportWeight ?? 0.4) +
      (dto.examWeight ?? 0.4);
    if (Math.abs(totalWeight - 1) > 0.001) {
      throw new BadRequestException(
        'Total bobot penilaian harus sama dengan 1.0',
      );
    }

    const practicum = await this.prisma.practicum.create({
      data: {
        code: dto.code,
        name: dto.name,
        description: dto.description,
        department: dto.department,
        credits: dto.credits,
        quota: dto.quota,
        fee: dto.fee,
        pretestWeight: dto.pretestWeight ?? 0.2,
        reportWeight: dto.reportWeight ?? 0.4,
        examWeight: dto.examWeight ?? 0.4,
        passingGrade: dto.passingGrade ?? 60,
        status: PracticumStatus.DRAFT,
      },
    });

    // Record on blockchain (async - don't wait)
    this.blockchain
      .createPracticum(practicum.id, dto.code, dto.quota, dto.fee)
      .then(async (txResult) => {
        await this.prisma.practicum.update({
          where: { id: practicum.id },
          data: {
            txHash: txResult.hash,
            blockNumber: txResult.blockNumber,
          },
        });
      })
      .catch((err) => console.error('Blockchain error:', err));

    // Audit log
    await this.audit.log({
      userId,
      action: 'CREATE_PRACTICUM',
      entity: 'Practicum',
      entityId: practicum.id,
      details: { code: dto.code, name: dto.name },
    });

    return practicum;
  }

  /**
   * FR-PRAC-04: Lihat daftar praktikum
   */
  async findAll(filter?: { status?: PracticumStatus; department?: string }) {
    return this.prisma.practicum.findMany({
      where: {
        ...(filter?.status && { status: filter.status }),
        ...(filter?.department && { department: filter.department }),
      },
      include: {
        lecturers: {
          include: { user: { select: { id: true, name: true } } },
        },
        _count: {
          select: { registrations: true, sessions: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * FR-PRAC-04: Lihat detail praktikum
   */
  async findOne(id: string) {
    const practicum = await this.prisma.practicum.findUnique({
      where: { id },
      include: {
        lecturers: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        assistants: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        sessions: { orderBy: { sessionNumber: 'asc' } },
        modules: { orderBy: { sessionNumber: 'asc' } },
        _count: { select: { registrations: true } },
      },
    });

    if (!practicum) {
      throw new NotFoundException(`Praktikum dengan ID '${id}' tidak ditemukan`);
    }

    return practicum;
  }

  /**
   * FR-PRAC-02: Edit praktikum
   */
  async updatePracticum(id: string, dto: UpdatePracticumDto, userId: string) {
    const practicum = await this.findOne(id);

    if (practicum.status === PracticumStatus.ACTIVE) {
      // Only allow certain fields to be updated when active
      const allowedFields = ['description', 'location', 'meetingUrl'];
      const hasRestrictedField = Object.keys(dto).some(
        (k) => !allowedFields.includes(k),
      );
      if (hasRestrictedField) {
        throw new BadRequestException(
          'Praktikum yang aktif tidak bisa diedit kecuali deskripsi',
        );
      }
    }

    const updated = await this.prisma.practicum.update({
      where: { id },
      data: dto,
    });

    await this.audit.log({
      userId,
      action: 'UPDATE_PRACTICUM',
      entity: 'Practicum',
      entityId: id,
      details: dto,
    });

    return updated;
  }

  /**
   * FR-PRAC-03: Nonaktifkan/aktifkan praktikum
   */
  async updateStatus(id: string, status: PracticumStatus, userId: string) {
    await this.findOne(id);

    const updated = await this.prisma.practicum.update({
      where: { id },
      data: { status },
    });

    await this.audit.log({
      userId,
      action: `PRACTICUM_STATUS_${status}`,
      entity: 'Practicum',
      entityId: id,
    });

    return updated;
  }

  /**
   * FR-PRAC-05: Kelola jadwal sesi
   */
  async addSession(
    practicumId: string,
    dto: CreateSessionDto,
    userId: string,
  ) {
    await this.findOne(practicumId);

    const session = await this.prisma.practicumSession.create({
      data: {
        practicumId,
        sessionNumber: dto.sessionNumber,
        title: dto.title,
        description: dto.description,
        scheduledAt: new Date(dto.scheduledAt),
        duration: dto.duration,
        location: dto.location,
        isOnline: dto.isOnline ?? false,
        meetingUrl: dto.meetingUrl,
      },
    });

    await this.audit.log({
      userId,
      action: 'ADD_SESSION',
      entity: 'PracticumSession',
      entityId: session.id,
    });

    return session;
  }

  /**
   * FR-PRAC-06: Upload modul ke IPFS
   */
  async uploadModule(
    practicumId: string,
    dto: UploadModuleDto,
    userId: string,
  ) {
    await this.findOne(practicumId);

    const module = await this.prisma.practicumModule.create({
      data: {
        practicumId,
        sessionNumber: dto.sessionNumber,
        title: dto.title,
        description: dto.description,
        ipfsHash: dto.ipfsHash,
        ipfsUrl: dto.ipfsUrl,
        uploadedBy: userId,
      },
    });

    await this.audit.log({
      userId,
      action: 'UPLOAD_MODULE',
      entity: 'PracticumModule',
      entityId: module.id,
      details: { ipfsHash: dto.ipfsHash },
    });

    return module;
  }

  /**
   * Assign lecturer to practicum
   */
  async assignLecturer(
    practicumId: string,
    dto: AssignLecturerDto,
    userId: string,
  ) {
    await this.findOne(practicumId);

    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user || (user.role !== Role.DOSEN && user.role !== Role.KEPALA_LAB)) {
      throw new BadRequestException('User harus berstatus Dosen atau Kepala Lab');
    }

    const assignment = await this.prisma.practicumLecturer.upsert({
      where: { practicumId_userId: { practicumId, userId: dto.userId } },
      update: { isCoordinator: dto.isCoordinator ?? false },
      create: {
        practicumId,
        userId: dto.userId,
        isCoordinator: dto.isCoordinator ?? false,
      },
    });

    return assignment;
  }

  /**
   * Assign assistant to practicum (with blockchain role grant)
   */
  async assignAssistant(
    practicumId: string,
    dto: AssignAssistantDto,
    userId: string,
  ) {
    await this.findOne(practicumId);

    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user || user.role !== Role.ASISTEN_LAB) {
      throw new BadRequestException('User harus berstatus Asisten Lab');
    }

    const assignment = await this.prisma.practicumAssistant.upsert({
      where: { practicumId_userId: { practicumId, userId: dto.userId } },
      update: { permissions: dto.permissions ?? {} },
      create: {
        practicumId,
        userId: dto.userId,
        permissions: dto.permissions ?? {},
      },
    });

    // Grant role on blockchain
    if (user.walletAddress) {
      this.blockchain
        .grantAssistantRole(user.walletAddress, practicumId)
        .then(async (txResult) => {
          await this.prisma.practicumAssistant.update({
            where: { id: assignment.id },
            data: { grantTxHash: txResult.hash },
          });
        })
        .catch((err) => console.error('Blockchain role grant error:', err));
    }

    return assignment;
  }

  /**
   * Get practicum registrations count (for quota check)
   */
  async getRegistrationCount(practicumId: string): Promise<number> {
    return this.prisma.registration.count({
      where: {
        practicumId,
        status: {
          notIn: ['CANCELLED', 'REFUNDED'],
        },
      },
    });
  }
}
