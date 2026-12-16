import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

/**
 * Tests run on the PostgreSQL in TEST_DATABASE_URL, or on an in-process one.
 * The in-process server has a single session, hence the single connection.
 */
export default async ({ provide }: TestProject) => {
  const external = process.env.TEST_DATABASE_URL;
  if (external) {
    provide('databaseUrl', external);
    return;
  }

  const database = await PGlite.create();
  const server = new PGLiteSocketServer({ db: database, port: 0 });
  await server.start();
  provide(
    'databaseUrl',
    `postgres://postgres@${server.getServerConn()}/postgres?max=1`,
  );

  return async () => {
    await server.stop();
    await database.close();
  };
};
