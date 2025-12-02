import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { RequestUser } from '../../auth/types/request-user.type';

export const CurrentUser = createParamDecorator(
  (property: keyof RequestUser | undefined, ctx: ExecutionContext) => {
    const request = ctx
      .switchToHttp()
      .getRequest<Request & { user?: RequestUser }>();

    if (!request.user) {
      throw new UnauthorizedException('Missing authenticated user');
    }

    // If a property is specified, return that property
    if (property) {
      return request.user[property];
    }

    return request.user;
  },
);
