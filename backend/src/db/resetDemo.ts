import { pool } from './client.js';
import { seedDemoBusiness } from './seed.js';

async function main() {
  console.log('Resetting demo business (kaveri-hardware) with fresh SAMPLE DATA...');
  await seedDemoBusiness({ forceReset: true });
  await pool.end();
}

main().catch(async (err) => {
  console.error('Reset demo failed:', err);
  await pool.end();
  process.exit(1);
});
