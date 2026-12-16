import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Environment } from '../config/environment.js';
import { requestFrom } from './request.js';

const digest = (value: string): Buffer =>
  createHash('sha256').update(value).digest();

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Environment, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const expected = this.config.get('ADMIN_API_KEY', { infer: true });
    const provided = requestFrom(context).headers['x-api-key'];
    if (
      !expected ||
      typeof provided !== 'string' ||
      !timingSafeEqual(digest(provided), digest(expected))
    ) {
      throw new UnauthorizedException('A valid x-api-key header is required');
    }
    return true;
  }
}
