import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { PracticumService } from './practicum.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import {
  CreatePracticumDto,
  UpdatePracticumDto,
  CreateSessionDto,
  UploadModuleDto,
  AssignLecturerDto,
  AssignAssistantDto,
} from './dto/practicum.dto';
import { PracticumStatus, Role } from '../../generated/prisma/enums';

@ApiTags('Practicums')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('practicums')
export class PracticumController {
  constructor(private readonly practicumService: PracticumService) {}

  // ============================================================
  // PRACTICUM CRUD
  // ============================================================

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.KEPALA_LAB, Role.DOSEN)
  @ApiOperation({ summary: 'Buat praktikum baru (FR-PRAC-01)' })
  @ApiResponse({ status: 201, description: 'Praktikum berhasil dibuat' })
  create(
    @Body() dto: CreatePracticumDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.practicumService.createPracticum(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Lihat semua praktikum (FR-PRAC-04)' })
  @ApiQuery({ name: 'status', enum: PracticumStatus, required: false })
  @ApiQuery({ name: 'department', required: false })
  findAll(
    @Query('status') status?: PracticumStatus,
    @Query('department') department?: string,
  ) {
    return this.practicumService.findAll({ status, department });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lihat detail praktikum' })
  findOne(@Param('id') id: string) {
    return this.practicumService.findOne(id);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.KEPALA_LAB, Role.DOSEN)
  @ApiOperation({ summary: 'Edit praktikum (FR-PRAC-02)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePracticumDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.practicumService.updatePracticum(id, dto, userId);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(Role.KEPALA_LAB, Role.DOSEN)
  @ApiOperation({ summary: 'Update status praktikum (FR-PRAC-03)' })
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: PracticumStatus,
    @CurrentUser('id') userId: string,
  ) {
    return this.practicumService.updateStatus(id, status, userId);
  }

  // ============================================================
  // SESSIONS
  // ============================================================

  @Post(':id/sessions')
  @UseGuards(RolesGuard)
  @Roles(Role.KEPALA_LAB, Role.DOSEN)
  @ApiOperation({ summary: 'Tambah sesi praktikum (FR-PRAC-05)' })
  addSession(
    @Param('id') practicumId: string,
    @Body() dto: CreateSessionDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.practicumService.addSession(practicumId, dto, userId);
  }

  // ============================================================
  // MODULES
  // ============================================================

  @Post(':id/modules')
  @UseGuards(RolesGuard)
  @Roles(Role.KEPALA_LAB, Role.DOSEN, Role.ASISTEN_LAB)
  @ApiOperation({ summary: 'Upload modul (FR-PRAC-06, FR-PRAC-07)' })
  uploadModule(
    @Param('id') practicumId: string,
    @Body() dto: UploadModuleDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.practicumService.uploadModule(practicumId, dto, userId);
  }

  // ============================================================
  // LECTURERS & ASSISTANTS
  // ============================================================

  @Post(':id/lecturers')
  @UseGuards(RolesGuard)
  @Roles(Role.KEPALA_LAB)
  @ApiOperation({ summary: 'Assign dosen ke praktikum' })
  assignLecturer(
    @Param('id') practicumId: string,
    @Body() dto: AssignLecturerDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.practicumService.assignLecturer(practicumId, dto, userId);
  }

  @Post(':id/assistants')
  @UseGuards(RolesGuard)
  @Roles(Role.KEPALA_LAB, Role.DOSEN)
  @ApiOperation({ summary: 'Assign asisten lab ke praktikum' })
  assignAssistant(
    @Param('id') practicumId: string,
    @Body() dto: AssignAssistantDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.practicumService.assignAssistant(practicumId, dto, userId);
  }
}
