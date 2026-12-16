import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { Sql } from 'postgres';

export const DATABASE = Symbol('DATABASE');

export type Database = PostgresJsDatabase & { $client: Sql };
