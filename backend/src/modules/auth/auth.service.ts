import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { SiweMessage } from 'siwe';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import {
  SiweLoginDto,
  EmailLoginDto,
  RegisterDto,
  AuthResponseDto,
} from './dto/auth.dto';
import { Role } from '../../generated/prisma/enums';

@Injectable()
export class AuthService {
  // In-memory nonce store (use Redis in production)
  private nonceStore = new Map<string, { nonce: string; expiresAt: Date }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  /**
   * FR-AUTH-01: Generate nonce for SIWE
   */
  generateNonce(address: string): string {
    const nonce = uuidv4().replace(/-/g, '').substring(0, 16);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    this.nonceStore.set(address.toLowerCase(), { nonce, expiresAt });
    return nonce;
  }

  /**
   * FR-AUTH-01: Login with SIWE (Sign-In with Ethereum)
   */
  async loginWithSiwe(dto: SiweLoginDto): Promise<AuthResponseDto> {
    const siweMessage = new SiweMessage(dto.message);

    // Validate nonce
    const stored = this.nonceStore.get(siweMessage.address.toLowerCase());
    if (!stored || stored.nonce !== siweMessage.nonce) {
      throw new UnauthorizedException('Nonce tidak valid atau sudah expired');
    }
    if (new Date() > stored.expiresAt) {
      throw new UnauthorizedException('Nonce sudah expired');
    }

    // Verify signature
    try {
      const result = await siweMessage.verify({ signature: dto.signature });
      if (!result.success) {
        throw new UnauthorizedException('Signature tidak valid');
      }
    } catch {
      throw new UnauthorizedException('Verifikasi signature gagal');
    }

    // Clear used nonce
    this.nonceStore.delete(siweMessage.address.toLowerCase());

    // Find or create user
    let user = await this.prisma.user.findUnique({
      where: { walletAddress: siweMessage.address },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          walletAddress: siweMessage.address,
          name: `User ${siweMessage.address.substring(0, 8)}`,
          role: Role.MAHASISWA,
        },
      });
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Akun tidak aktif');
    }

    return this.generateTokens(user);
  }

  /**
   * FR-AUTH-02: Login with email and password
   */
  async loginWithEmail(dto: EmailLoginDto): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Email atau password salah');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email atau password salah');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Akun tidak aktif');
    }

    return this.generateTokens(user);
  }

  /**
   * Register new user (admin only in production)
   */
  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    // Check if email already exists
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: dto.email },
          ...(dto.nim ? [{ nim: dto.nim }] : []),
          ...(dto.walletAddress ? [{ walletAddress: dto.walletAddress }] : []),
        ],
      },
    });

    if (existing) {
      throw new ConflictException('User dengan data tersebut sudah terdaftar');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        walletAddress: dto.walletAddress,
        nim: dto.nim,
        nip: dto.nip,
        role: dto.role,
        passwordHash,
      },
    });

    return this.generateTokens(user);
  }

  /**
   * FR-AUTH-04: Refresh token
   */
  async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.config.get('JWT_REFRESH_SECRET'),
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('Token tidak valid');
      }

      const accessToken = this.jwtService.sign(
        { sub: user.id, role: user.role, walletAddress: user.walletAddress },
        { expiresIn: this.config.get('JWT_EXPIRES_IN', '7d') },
      );

      return { accessToken };
    } catch {
      throw new UnauthorizedException('Refresh token tidak valid');
    }
  }

  /**
   * Validate user by JWT payload (used by guard)
   */
  async validateUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('User tidak ditemukan atau tidak aktif');
    }

    return user;
  }

  private generateTokens(user: any): AuthResponseDto {
    const payload = {
      sub: user.id,
      role: user.role,
      walletAddress: user.walletAddress,
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: this.config.get('JWT_EXPIRES_IN', '7d'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.config.get('JWT_REFRESH_SECRET'),
      expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '30d'),
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        walletAddress: user.walletAddress,
        role: user.role,
      },
    };
  }
}
