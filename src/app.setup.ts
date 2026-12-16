import compress from '@fastify/compress';
import helmet from '@fastify/helmet';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ReadableValidationPipe } from './common/validation.pipe.js';
import { type Environment, parseOrigins } from './config/environment.js';

const logger = new Logger('HTTP');

export const setUpApp = async (app: NestFastifyApplication): Promise<void> => {
  const config = app.get<ConfigService<Environment, true>>(ConfigService);

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: { scriptSrc: ["'self'", 'https://unpkg.com/'] },
    },
  });
  await app.register(compress);
  app.enableCors({
    origin: parseOrigins(config.get('CORS_ORIGINS', { infer: true })),
  });
  app.useGlobalPipes(new ReadableValidationPipe());
  app.enableShutdownHooks();

  app
    .getHttpAdapter()
    .getInstance()
    .addHook('onResponse', (request, reply, done) => {
      const path = request.url.split('?')[0];
      const duration = Math.round(reply.elapsedTime);
      logger.log(`${request.method} ${path} ${reply.statusCode} ${duration}ms`);
      done();
    });

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Travel API')
      .setDescription('Browse trips and book seats')
      .setVersion('1.0')
      .addApiKey({ type: 'apiKey', name: 'x-api-key', in: 'header' }, 'admin')
      .build(),
  );
  SwaggerModule.setup('docs', app, document);
};
