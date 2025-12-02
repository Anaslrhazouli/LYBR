import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  JwtModule,
  type JwtModuleOptions,
  type JwtSignOptions,
} from '@nestjs/jwt';
import type { StringValue } from 'ms';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../users/users.module';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';

const DEFAULT_JWT_SECRET = 'development-secret';
const DEFAULT_JWT_EXPIRES_IN = '15m' as const;

const resolveExpiresIn = (raw?: string): StringValue => {
  if (!raw) {
    return DEFAULT_JWT_EXPIRES_IN;
  }

  const candidate = raw.trim();
  if (!candidate) {
    return DEFAULT_JWT_EXPIRES_IN;
  }

  return candidate as StringValue;
};

@Module({
  imports: [
    ConfigModule,
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService): JwtModuleOptions => {
        const secret = config.get<string>('JWT_SECRET') ?? DEFAULT_JWT_SECRET;
        const expiresInConfig = config.get<string>('JWT_EXPIRES_IN');
        const expiresIn = resolveExpiresIn(expiresInConfig);
        const signOptions: JwtSignOptions = {
          expiresIn,
        };

        return { secret, signOptions };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtAuthGuard],
  exports: [AuthService, JwtAuthGuard],
})
export class AuthModule {}
