import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import {
  SiweLoginDto,
  EmailLoginDto,
  RegisterDto,
  RefreshTokenDto,
  NonceResponseDto,
  AuthResponseDto,
} from './dto/auth.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import type { Request as ExpressRequest } from 'express';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('nonce')
  @ApiOperation({ summary: 'Generate nonce for SIWE login' })
  @ApiQuery({ name: 'address', description: 'Wallet address' })
  @ApiResponse({ status: 200, type: NonceResponseDto })
  getNonce(@Query('address') address: string): NonceResponseDto {
    const nonce = this.authService.generateNonce(address);
    return { nonce };
  }

  @Post('login/wallet')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login dengan wallet (SIWE - FR-AUTH-01)' })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Signature tidak valid' })
  loginWithWallet(@Body() dto: SiweLoginDto): Promise<AuthResponseDto> {
    return this.authService.loginWithSiwe(dto);
  }

  @Post('login/email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login dengan email (FR-AUTH-02)' })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Email atau password salah' })
  loginWithEmail(@Body() dto: EmailLoginDto): Promise<AuthResponseDto> {
    return this.authService.loginWithEmail(dto);
  }

  @Post('register')
  @ApiOperation({ summary: 'Daftarkan user baru' })
  @ApiResponse({ status: 201, type: AuthResponseDto })
  @ApiResponse({ status: 409, description: 'User sudah terdaftar' })
  register(@Body() dto: RegisterDto): Promise<AuthResponseDto> {
    return this.authService.register(dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token (FR-AUTH-04)' })
  refreshToken(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto.refreshToken);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout (FR-AUTH-05)' })
  logout() {
    // In production, add token to blacklist in Redis
    return { message: 'Logout berhasil' };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get current user profile' })
  getMe(@Request() req: ExpressRequest & { user: unknown }) {
    return req.user;
  }
}
