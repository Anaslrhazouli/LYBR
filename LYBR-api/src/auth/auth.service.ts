import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import type { StringValue } from 'ms';
import { JwtPayload } from './types/jwt-payload.type';
import { RequestUser } from './types/request-user.type';

const HASH_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new BadRequestException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, HASH_ROUNDS);
    const user = await this.usersService.createUser({
      name: dto.name,
      email: dto.email,
      phone: dto.phone,
      passwordHash,
      role: dto.role ?? UserRole.artist,
    });

    return {
      user,
      accessToken: this.createAccessToken(user.id, user.email, user.role),
    };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('INVALID_CREDENTIALS');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('INVALID_CREDENTIALS');
    }

    const expiresIn: StringValue | undefined = dto.rememberMe ? ('30d' as StringValue) : undefined;

    return {
      user: this.usersService.toPublicUser(user),
      accessToken: this.createAccessToken(user.id, user.email, user.role, expiresIn),
    };
  }

  async getProfile(user: RequestUser) {
    const dbUser = await this.usersService.findById(user.userId);
    if (!dbUser) {
      throw new UnauthorizedException('User no longer exists');
    }

    return this.usersService.toPublicUser(dbUser);
  }

  private createAccessToken(
    userId: string,
    email: string,
    role: UserRole,
    expiresIn?: StringValue,
  ): string {
    const payload: JwtPayload = { sub: userId, email, role };
    return expiresIn
      ? this.jwtService.sign(payload, { expiresIn })
      : this.jwtService.sign(payload);
  }
}
