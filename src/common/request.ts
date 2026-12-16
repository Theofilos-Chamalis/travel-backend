import type { ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext, type GqlContextType } from '@nestjs/graphql';
import type { FastifyReply, FastifyRequest } from 'fastify';

export const replyFrom = (context: ExecutionContext): FastifyReply =>
  context.getType<GqlContextType>() === 'graphql'
    ? GqlExecutionContext.create(context).getContext<{ reply: FastifyReply }>()
        .reply
    : context.switchToHttp().getResponse<FastifyReply>();

export const requestFrom = (context: ExecutionContext): FastifyRequest =>
  replyFrom(context).request;
