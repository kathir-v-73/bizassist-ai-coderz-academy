import crypto from 'node:crypto';
import { desc } from 'drizzle-orm';
import { classifyRawMessage } from '../ai/classifier.service.js';
import { env } from '../config/env.js';
import { db } from '../db/client.js';
import { evaluationRuns, type EvalCaseResult } from '../db/schema.js';
import { EVAL_DATASET } from './dataset.js';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runEvaluation(params?: {
  businessId?: string | null;
  limit?: number;
  notes?: string;
}) {
  const limit = Math.min(EVAL_DATASET.length, Math.max(1, params?.limit ?? EVAL_DATASET.length));
  const subset = EVAL_DATASET.slice(0, limit);

  const results: EvalCaseResult[] = [];
  let catCorrect = 0;
  let langCorrect = 0;
  let prioCorrect = 0;
  let modelUsed = env.GEMINI_MODEL;

  for (let i = 0; i < subset.length; i++) {
    const tc = subset[i]!;
    if (i > 0) await sleep(250);

    try {
      const { data, model } = await classifyRawMessage({
        businessId: params?.businessId ?? null,
        message: tc.message,
      });
      modelUsed = model;
      const categoryMatch = data.category === tc.expectedCategory;
      const languageMatch = data.language === tc.expectedLanguage;
      const priorityMatch = data.priority === tc.expectedPriority;
      if (categoryMatch) catCorrect++;
      if (languageMatch) langCorrect++;
      if (priorityMatch) prioCorrect++;

      results.push({
        id: tc.id,
        message: tc.message,
        expectedCategory: tc.expectedCategory,
        expectedLanguage: tc.expectedLanguage,
        expectedPriority: tc.expectedPriority,
        actualCategory: data.category,
        actualLanguage: data.language,
        actualPriority: data.priority,
        categoryMatch,
        languageMatch,
        priorityMatch,
        passed: categoryMatch && languageMatch && priorityMatch,
        notes: data.needs_human_review ? `human_review=true; ${data.reason}` : data.reason,
      });
    } catch (err) {
      results.push({
        id: tc.id,
        message: tc.message,
        expectedCategory: tc.expectedCategory,
        expectedLanguage: tc.expectedLanguage,
        expectedPriority: tc.expectedPriority,
        actualCategory: 'error',
        actualLanguage: 'error',
        actualPriority: 'error',
        categoryMatch: false,
        languageMatch: false,
        priorityMatch: false,
        passed: false,
        notes: err instanceof Error ? err.message : 'AI call failed',
      });
    }
  }

  const sampleSize = subset.length;
  const categoryAccuracy = Number(((catCorrect / sampleSize) * 100).toFixed(1));
  const languageAccuracy = Number(((langCorrect / sampleSize) * 100).toFixed(1));
  const priorityAccuracy = Number(((prioCorrect / sampleSize) * 100).toFixed(1));

  const id = crypto.randomUUID();
  const noteText =
    params?.notes ??
    `Small fictional test set (${sampleSize} enquiries across English, Tamil, Tanglish). Not proof of general production accuracy.`;

  await db.insert(evaluationRuns).values({
    id,
    businessId: params?.businessId ?? null,
    modelUsed,
    sampleSize,
    categoryAccuracy,
    languageAccuracy,
    priorityAccuracy,
    results,
    notes: noteText,
  });

  const rows = await db
    .select()
    .from(evaluationRuns)
    .orderBy(desc(evaluationRuns.createdAt))
    .limit(1);

  return rows[0]!;
}

export async function getLatestEvaluation() {
  const rows = await db
    .select()
    .from(evaluationRuns)
    .orderBy(desc(evaluationRuns.createdAt))
    .limit(5);
  return {
    latest: rows[0] ?? null,
    history: rows,
    datasetSize: EVAL_DATASET.length,
  };
}
