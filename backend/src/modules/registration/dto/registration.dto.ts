import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRegistrationDto {
  @ApiProperty({ description: 'ID praktikum yang ingin didaftar' })
  @IsString()
  practicumId: string;
}

export class ApproveRegistrationDto {
  @ApiProperty({ description: 'ID pendaftaran yang di-approve' })
  @IsString()
  registrationId: string;
}

export class CancelRegistrationDto {
  @ApiProperty({ description: 'Alasan pembatalan' })
  @IsString()
  reason: string;
}

export class RefundRegistrationDto {
  @ApiProperty({ description: 'ID pendaftaran yang di-refund' })
  @IsString()
  registrationId: string;

  @ApiPropertyOptional({ description: 'Alasan refund' })
  @IsOptional()
  @IsString()
  reason?: string;
}
