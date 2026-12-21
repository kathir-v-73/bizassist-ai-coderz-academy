import { pool } from '../db/client.js';
import { runEvaluation } from './evalService.js';

const limitArg = process.argv[2] ? Number(process.argv[2]) : undefined;

async function main() {
  console.log(`Starting BizAssist AI classifier evaluation (limit=${limitArg ?? 'all 35'})...`);
  const run = await runEvaluation({ limit: limitArg });
  console.log('\n=== EVALUATION SUMMARY ===');
  console.log(`Model:             ${run.modelUsed}`);
  console.log(`Sample size:       ${run.sampleSize} (small fictional test set, NOT general accuracy)`);
  console.log(`Category accuracy: ${run.categoryAccuracy}%`);
  console.log(`Language accuracy: ${run.languageAccuracy}%`);
  console.log(`Priority accuracy: ${run.priorityAccuracy}%`);

  const misses = run.results.filter((r) => !r.passed);
  console.log(`\nMismatches (${misses.length}):`);
  for (const m of misses) {
    console.log(
      `- [${m.id}] exp=(${m.expectedCategory}/${m.expectedLanguage}/${m.expectedPriority}) got=(${m.actualCategory}/${m.actualLanguage}/${m.actualPriority}) | "${m.message}"`,
    );
  }
  await pool.end();
}

main().catch(async (err) => {
  console.error('Evaluation failed:', err);
  await pool.end();
  process.exit(1);
});
