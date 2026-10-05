import {
  IsString,
  IsOptional,
  IsEmail,
  IsEnum,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '../../../generated/prisma/enums';

export class SiweLoginDto {
  @ApiProperty({ description: 'EIP-4361 SIWE message' })
  @IsString()
  message: string;

  @ApiProperty({ description: 'Signed message signature' })
  @IsString()
  signature: string;
}

export class EmailLoginDto {
  @ApiProperty({ example: 'user@university.ac.id' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @MinLength(8)
  password: string;
}

export class RegisterDto {
  @ApiProperty({ example: 'Budi Santoso' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'budi@example.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: '0x1234...' })
  @IsOptional()
  @IsString()
  walletAddress?: string;

  @ApiPropertyOptional({ example: '20210001' })
  @IsOptional()
  @IsString()
  nim?: string;

  @ApiPropertyOptional({ example: '198501012010011001' })
  @IsOptional()
  @IsString()
  nip?: string;

  @ApiProperty({ enum: Role })
  @IsEnum(Role)
  role: Role;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @MinLength(8)
  password: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  refreshToken: string;
}

export class NonceResponseDto {
  @ApiProperty()
  nonce: string;
}

export class AuthResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  refreshToken: string;

  @ApiProperty()
  user: {
    id: string;
    name: string;
    email: string;
    walletAddress: string;
    role: Role;
  };
}
