import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsPort,
  IsString,
  Matches,
  MinLength,
  validateSync,
} from 'class-validator';

export class Environment {
  @IsPort()
  PORT = '3000';

  @Matches(/^postgres(ql)?:\/\//, {
    message: 'DATABASE_URL must start with postgres:// or postgresql://',
  })
  DATABASE_URL: string;

  @IsString()
  CORS_ORIGINS = '';

  @Transform(({ value }) => value || undefined)
  @IsOptional()
  @MinLength(32)
  ADMIN_API_KEY?: string;

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  SEED_DEMO_TRIPS = false;
}

export const validateEnvironment = (
  values: Record<string, unknown>,
): Environment => {
  const environment = plainToInstance(Environment, values, {
    exposeDefaultValues: true,
  });
  const problems = validateSync(environment).flatMap(({ constraints }) =>
    Object.values(constraints ?? {}),
  );
  if (problems.length > 0) {
    throw new Error(`Invalid environment:\n- ${problems.join('\n- ')}`);
  }
  return environment;
};

export const parseOrigins = (value: string): string[] =>
  value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
