import {
  IsString,
  IsNumber,
  IsOptional,
  IsEnum,
  Min,
  Max,
  IsPositive,
  IsDecimal,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { PracticumStatus } from '../../../generated/prisma/enums';
import { Type } from 'class-transformer';

export class CreatePracticumDto {
  @ApiProperty({ example: 'KIM-LAB-101' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'Praktikum Kimia Dasar' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Praktikum kimia dasar untuk mahasiswa semester 1' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'Teknik Kimia' })
  @IsString()
  department: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  credits: number;

  @ApiProperty({ example: 30 })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  quota: number;

  @ApiProperty({ example: 150000, description: 'Biaya praktikum dalam Rupiah' })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  fee: number;

  @ApiPropertyOptional({ example: 0.2 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  pretestWeight?: number;

  @ApiPropertyOptional({ example: 0.4 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  reportWeight?: number;

  @ApiPropertyOptional({ example: 0.4 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  examWeight?: number;

  @ApiPropertyOptional({ example: 60 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  passingGrade?: number;
}

export class UpdatePracticumDto extends PartialType(CreatePracticumDto) {}

export class CreateSessionDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  sessionNumber: number;

  @ApiProperty({ example: 'Pengenalan Alat Lab' })
  @IsString()
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: '2026-10-15T08:00:00.000Z' })
  @IsString()
  scheduledAt: string;

  @ApiProperty({ example: 120, description: 'Durasi dalam menit' })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  duration: number;

  @ApiPropertyOptional({ example: 'Lab Kimia Dasar Lt.2' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  isOnline?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  meetingUrl?: string;
}

export class UploadModuleDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  sessionNumber: number;

  @ApiProperty({ example: 'Modul 1 - Pengenalan Alat' })
  @IsString()
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'QmHash...', description: 'IPFS hash dari file' })
  @IsString()
  ipfsHash: string;

  @ApiProperty({ example: 'https://gateway.pinata.cloud/ipfs/QmHash...' })
  @IsString()
  ipfsUrl: string;
}

export class AssignLecturerDto {
  @ApiProperty({ description: 'User ID dosen' })
  @IsString()
  userId: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  isCoordinator?: boolean;
}

export class AssignAssistantDto {
  @ApiProperty({ description: 'User ID asisten lab' })
  @IsString()
  userId: string;

  @ApiPropertyOptional({ description: 'Permissions JSON object' })
  @IsOptional()
  permissions?: object;
}
