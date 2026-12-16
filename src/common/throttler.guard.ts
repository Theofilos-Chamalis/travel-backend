import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { replyFrom, requestFrom } from './request.js';

@Injectable()
export class RequestThrottlerGuard extends ThrottlerGuard {
  protected override getRequestResponse(context: ExecutionContext) {
    return { req: requestFrom(context), res: replyFrom(context) };
  }
}
