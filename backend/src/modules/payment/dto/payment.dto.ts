import { IsString, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '../../../generated/prisma/enums';

export class CreatePaymentDto {
  @ApiProperty({ description: 'Registration ID' })
  @IsString()
  registrationId: string;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.VIRTUAL_ACCOUNT })
  @IsEnum(PaymentMethod)
  method: PaymentMethod;

  @ApiPropertyOptional({ description: 'Nama bank untuk VA (BCA, BNI, BRI, Mandiri)' })
  @IsOptional()
  @IsString()
  bank?: string;
}

export class MidtransWebhookDto {
  @ApiProperty()
  order_id: string;

  @ApiProperty()
  status_code: string;

  @ApiProperty()
  gross_amount: string;

  @ApiProperty()
  payment_type: string;

  @ApiProperty()
  transaction_status: string;

  @ApiProperty()
  fraud_status: string;

  @ApiProperty()
  signature_key: string;

  @ApiPropertyOptional()
  transaction_time?: string;

  @ApiPropertyOptional()
  va_numbers?: Array<{ bank: string; va_number: string }>;
}
