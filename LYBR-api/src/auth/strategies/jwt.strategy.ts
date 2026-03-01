import type { Request } from 'express';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type StrategyOptions } from 'passport-jwt';
import { JwtPayload } from '../types/jwt-payload.type';
import { RequestUser } from '../types/request-user.type';
import { AUTH_COOKIE_NAME } from '../constants/cookie.constants';

const DEFAULT_JWT_SECRET = 'super-secret-development-key';

type JwtRequestExtractor = (req: Request) => string | null;

const jwtFromCookieOrHeader: JwtRequestExtractor = (request: Request) => {
  // 1. Try httpOnly cookie first (web client)
  const cookieToken = (request as any).cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }

  // 2. Fall back to Authorization: Bearer header (mobile client)
  const authorizationHeader = request.headers?.authorization;
  if (typeof authorizationHeader !== 'string') {
    return null;
  }

  const [scheme, token] = authorizationHeader.split(' ');
  if (!token || scheme.toLowerCase() !== 'bearer') {
    return null;
  }

  return token;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    const secret = configService.get<string>('JWT_SECRET');
    const options: StrategyOptions = {
      jwtFromRequest: jwtFromCookieOrHeader,
      ignoreExpiration: false,
      secretOrKey: secret ?? DEFAULT_JWT_SECRET,
    };

    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    super(options);
  }

  validate(payload: JwtPayload): RequestUser {
    return {
      userId: payload.sub,
      email: payload.email,
      role: payload.role,
    };
  }
}
