import type { Request } from 'express';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type StrategyOptions } from 'passport-jwt';
import { JwtPayload } from '../types/jwt-payload.type';
import { RequestUser } from '../types/request-user.type';

const DEFAULT_JWT_SECRET = 'super-secret-development-key';

type JwtRequestExtractor = (req: Request) => string | null;

const jwtFromAuthHeader: JwtRequestExtractor = (request: Request) => {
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
      jwtFromRequest: jwtFromAuthHeader,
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
