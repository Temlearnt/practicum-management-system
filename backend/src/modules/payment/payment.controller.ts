import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { PaymentService } from './payment.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreatePaymentDto, MidtransWebhookDto } from './dto/payment.dto';
import { Role } from '../../generated/prisma/enums';

@ApiTags('Payments')
@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.MAHASISWA)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Buat pembayaran VA atau QRIS (FR-PAY-01, FR-PAY-02)' })
  @ApiResponse({ status: 201, description: 'Transaksi berhasil dibuat' })
  create(
    @Body() dto: CreatePaymentDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.paymentService.createPayment(dto, userId);
  }

  @Get('history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Riwayat pembayaran saya (FR-PAY-05)' })
  getHistory(@CurrentUser('id') userId: string) {
    return this.paymentService.getPaymentHistory(userId);
  }

  @Post('webhook/midtrans')
  @ApiOperation({
    summary: 'Webhook Midtrans (FR-PAY-03, FR-PAY-04) — hanya untuk Midtrans server',
  })
  @ApiResponse({ status: 200, description: 'Webhook diproses' })
  handleWebhook(@Body() webhookData: MidtransWebhookDto) {
    return this.paymentService.handleWebhook(webhookData);
  }

  @Post(':id/refund')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KEPALA_LAB)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Refund pembayaran (FR-PAY-06)' })
  refund(
    @Param('id') paymentId: string,
    @Body('reason') reason: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.paymentService.refund(paymentId, adminId, reason);
  }
}
