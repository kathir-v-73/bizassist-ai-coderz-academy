import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { db, pool } from './client.js';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runMigrations(): Promise<void> {
  const migrationsFolder = path.resolve(__dirname, 'migrations');
  logger.info({ migrationsFolder }, 'Running MySQL Drizzle migrations...');
  await migrate(db, { migrationsFolder });
  logger.info('MySQL migrations completed successfully.');
  await pool.end();
}

runMigrations().catch(async (err: unknown) => {
  logger.error({ err }, 'Migration failed');
  await pool.end();
  process.exit(1);
});
