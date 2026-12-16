import {
  BadRequestException,
  type ValidationError,
  ValidationPipe,
} from '@nestjs/common';

/** Puts the reasons in the error message, the only part GraphQL sends back. */
export class ReadableValidationPipe extends ValidationPipe {
  constructor() {
    super({ whitelist: true, forbidNonWhitelisted: true, transform: true });
  }

  override createExceptionFactory() {
    return (errors: ValidationError[] = []) =>
      new BadRequestException(this.flattenValidationErrors(errors).join(', '));
  }
}
