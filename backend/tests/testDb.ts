import { getActiveDatabaseUrl } from '../src/config/env.js';
import { pool } from '../src/db/client.js';

const TABLES = [
  'evaluation_runs',
  'audit_logs',
  'ai_usage_logs',
  'promotional_drafts',
  'feedback_analysis',
  'feedback',
  'document_chunks',
  'business_documents',
  'generated_replies',
  'enquiry_classifications',
  'enquiries',
  'products',
  'business_members',
  'businesses',
  'users',
];

export async function resetTestDatabase(): Promise<void> {
  const url = getActiveDatabaseUrl();
  if (!url.includes('_test')) {
    throw new Error(`Refusing to reset non-test database: ${url}`);
  }
  const conn = await pool.getConnection();
  try {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const table of TABLES) {
      await conn.query(`TRUNCATE TABLE \`${table}\``);
    }
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
  } finally {
    conn.release();
  }
}
