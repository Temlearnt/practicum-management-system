import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { AuditService } from '../audit/audit.service';
import { CreatePaymentDto, MidtransWebhookDto } from './dto/payment.dto';
import {
  PaymentStatus,
  PaymentMethod,
  RegistrationStatus,
} from '../../generated/prisma/enums';
import * as crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
const Midtrans = require('midtrans-client');

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);
  private readonly snap: any;
  private readonly coreApi: any;

  constructor(
    private readonly prisma: PrismaService,
    private readonly blockchain: BlockchainService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {
    this.snap = new Midtrans.Snap({
      isProduction: this.config.get<boolean>('MIDTRANS_IS_PRODUCTION', false),
      serverKey: this.config.get<string>('MIDTRANS_SERVER_KEY', ''),
      clientKey: this.config.get<string>('MIDTRANS_CLIENT_KEY', ''),
    });

    this.coreApi = new Midtrans.CoreApi({
      isProduction: this.config.get<boolean>('MIDTRANS_IS_PRODUCTION', false),
      serverKey: this.config.get<string>('MIDTRANS_SERVER_KEY', ''),
      clientKey: this.config.get<string>('MIDTRANS_CLIENT_KEY', ''),
    });
  }

  /**
   * FR-PAY-01 & FR-PAY-02: Generate VA atau QRIS via Midtrans
   */
  async createPayment(dto: CreatePaymentDto, userId: string) {
    // Find registration
    const registration = await this.prisma.registration.findUnique({
      where: { id: dto.registrationId },
      include: {
        practicum: true,
        user: true,
      },
    });

    if (!registration) throw new NotFoundException('Pendaftaran tidak ditemukan');
    if (registration.userId !== userId) {
      throw new BadRequestException('Anda tidak bisa membayar untuk pendaftaran orang lain');
    }
    if (registration.status !== RegistrationStatus.APPROVED) {
      throw new BadRequestException('Pendaftaran harus disetujui terlebih dahulu');
    }

    // FR-PAY-07: Idempotency - check if payment already exists
    const existingPayment = await this.prisma.payment.findFirst({
      where: {
        registrationId: dto.registrationId,
        status: { in: [PaymentStatus.PENDING, PaymentStatus.SUCCESS] },
      },
    });

    if (existingPayment?.status === PaymentStatus.SUCCESS) {
      throw new BadRequestException('Pembayaran sudah berhasil dilakukan');
    }

    // Generate unique order ID
    const orderId = `SIPRAM-${dto.registrationId.substring(0, 8)}-${Date.now()}`;
    const amount = Number(registration.practicum.fee);
    const idempotencyKey = uuidv4();

    // Create payment record
    const payment = await this.prisma.payment.create({
      data: {
        registrationId: dto.registrationId,
        userId,
        amount: amount,
        status: PaymentStatus.PENDING,
        method: dto.method,
        midtransOrderId: orderId,
        idempotencyKey,
        expiredAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      },
    });

    // Call Midtrans API
    try {
      let midtransResponse: any;

      // Also prepare Snap token so frontend can use Snap.js pop-up
      let snapToken: string | undefined;
      let snapRedirectUrl: string | undefined;
      try {
        const snapTx = await this.snap.createTransaction({
          transaction_details: { order_id: orderId, gross_amount: amount },
          customer_details: {
            first_name: registration.user.name,
            email: registration.user.email,
            phone: registration.user.phoneNumber,
          },
          item_details: [
            {
              id: registration.practicum.id,
              price: amount,
              quantity: 1,
              name: `Praktikum ${registration.practicum.name}`,
            },
          ],
        });
        snapToken = snapTx?.token;
        snapRedirectUrl = snapTx?.redirect_url;
      } catch {
        // Non-fatal when Core API charge succeeded
      }

      if (dto.method === PaymentMethod.VIRTUAL_ACCOUNT) {
        // FR-PAY-01: Generate VA
        midtransResponse = await this.coreApi.charge({
          payment_type: 'bank_transfer',
          transaction_details: {
            order_id: orderId,
            gross_amount: amount,
          },
          bank_transfer: {
            bank: dto.bank || 'bni',
          },
          customer_details: {
            first_name: registration.user.name,
            email: registration.user.email,
            phone: registration.user.phoneNumber,
          },
          item_details: [
            {
              id: registration.practicum.id,
              price: amount,
              quantity: 1,
              name: `Praktikum ${registration.practicum.name}`,
            },
          ],
        });

        // Update with VA details
        const vaNumber = midtransResponse.va_numbers?.[0]?.va_number;
        const vaBank = midtransResponse.va_numbers?.[0]?.bank;

        await this.prisma.payment.update({
          where: { id: payment.id },
          data: {
            vaNumber,
            vaBank,
            midtransToken: snapToken || midtransResponse.transaction_id,
          },
        });

        return {
          ...payment,
          vaNumber,
          vaBank,
          snapToken,
          snapRedirectUrl,
          amount,
          expiredAt: payment.expiredAt,
        };
      } else {
        // FR-PAY-02: Generate QRIS
        midtransResponse = await this.coreApi.charge({
          payment_type: 'qris',
          transaction_details: {
            order_id: orderId,
            gross_amount: amount,
          },
          customer_details: {
            first_name: registration.user.name,
            email: registration.user.email,
          },
        });

        const qrisCode = midtransResponse.actions?.find(
          (a: any) => a.name === 'generate-qr-code',
        )?.url;

        await this.prisma.payment.update({
          where: { id: payment.id },
          data: {
            qrisCode,
            midtransToken: snapToken || midtransResponse.transaction_id,
          },
        });

        return {
          ...payment,
          qrisCode,
          snapToken,
          snapRedirectUrl,
          amount,
          expiredAt: payment.expiredAt,
        };
      }
    } catch (error) {
      this.logger.error('Midtrans payment creation failed:', error);
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.FAILED },
      });
      throw new BadRequestException('Gagal membuat transaksi pembayaran');
    }
  }

  /**
   * FR-PAY-03 & FR-PAY-04: Handle Midtrans webhook
   */
  async handleWebhook(webhookData: MidtransWebhookDto) {
    // FR-PAY-03: Verify signature with constant-time comparison
    const serverKey = this.config.get<string>('MIDTRANS_SERVER_KEY', '').trim();
    if (!serverKey || !webhookData.signature_key) {
      throw new BadRequestException('Signature webhook tidak valid');
    }

    const expectedSignature = crypto
      .createHash('sha512')
      .update(
        `${webhookData.order_id}${webhookData.status_code}${webhookData.gross_amount}${serverKey}`,
      )
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf8');
    const providedBuf = Buffer.from(webhookData.signature_key.trim().toLowerCase(), 'utf8');
    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      throw new BadRequestException('Signature webhook tidak valid');
    }

    // Find payment by order ID
    const payment = await this.prisma.payment.findUnique({
      where: { midtransOrderId: webhookData.order_id },
      include: { registration: true },
    });

    if (!payment) {
      this.logger.warn(`Payment not found for order: ${webhookData.order_id}`);
      return { status: 'ignored' };
    }

    // FR-PAY-07: Idempotency check
    if (payment.status === PaymentStatus.SUCCESS) {
      this.logger.log(`Duplicate webhook ignored for order: ${webhookData.order_id}`);
      return { status: 'already_processed' };
    }

    const transactionStatus = webhookData.transaction_status;
    const fraudStatus = webhookData.fraud_status;

    let newStatus: PaymentStatus = PaymentStatus.PENDING;

    if (transactionStatus === 'capture' || transactionStatus === 'settlement') {
      if (fraudStatus === 'accept' || !fraudStatus) {
        newStatus = PaymentStatus.SUCCESS;
      }
    } else if (['deny', 'cancel', 'expire'].includes(transactionStatus)) {
      newStatus = transactionStatus === 'expire'
        ? PaymentStatus.EXPIRED
        : PaymentStatus.FAILED;
    }

    // Update payment
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: newStatus,
        paidAt: newStatus === PaymentStatus.SUCCESS ? new Date() : undefined,
      },
    });

    // If payment successful, update registration and blockchain
    if (newStatus === PaymentStatus.SUCCESS) {
      await this.prisma.registration.update({
        where: { id: payment.registrationId },
        data: {
          status: RegistrationStatus.PAID,
          paidAt: new Date(),
        },
      });

      // FR-PAY-04: Update on-chain
      this.blockchain
        .updatePaymentStatus(payment.registrationId, true)
        .then(async (txResult) => {
          await this.prisma.payment.update({
            where: { id: payment.id },
            data: {
              txHash: txResult.hash,
              blockNumber: txResult.blockNumber,
            },
          });
        })
        .catch((err) => this.logger.error('Blockchain payment update failed:', err));

      await this.audit.log({
        action: 'PAYMENT_SUCCESS',
        entity: 'Payment',
        entityId: payment.id,
        details: { orderId: webhookData.order_id, amount: webhookData.gross_amount },
      });
    }

    return { status: 'processed', paymentStatus: newStatus };
  }

  /**
   * FR-PAY-05: Riwayat pembayaran
   */
  async getPaymentHistory(userId: string) {
    return this.prisma.payment.findMany({
      where: { userId },
      include: {
        registration: {
          include: {
            practicum: { select: { name: true, code: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * FR-PAY-06: Refund via Midtrans
   */
  async refund(paymentId: string, adminId: string, reason?: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) throw new NotFoundException('Pembayaran tidak ditemukan');
    if (payment.status !== PaymentStatus.SUCCESS) {
      throw new BadRequestException('Hanya pembayaran yang sukses yang bisa direfund');
    }

    try {
      await this.coreApi.transaction.refund(payment.midtransOrderId, {
        reason: reason || 'Admin initiated refund',
      });

      await this.prisma.payment.update({
        where: { id: paymentId },
        data: { status: PaymentStatus.REFUNDED },
      });

      await this.prisma.registration.update({
        where: { id: payment.registrationId },
        data: { status: RegistrationStatus.REFUNDED },
      });

      await this.audit.log({
        userId: adminId,
        action: 'REFUND_PAYMENT',
        entity: 'Payment',
        entityId: paymentId,
        details: { reason },
      });

      return { message: 'Refund berhasil diproses' };
    } catch (error) {
      this.logger.error('Refund failed:', error);
      throw new BadRequestException('Gagal memproses refund');
    }
  }
}
