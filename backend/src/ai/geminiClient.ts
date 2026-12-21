import crypto from 'node:crypto';
import { GoogleGenAI, type Schema } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env.js';
import { db } from '../db/client.js';
import { aiUsageLogs } from '../db/schema.js';
import { AppError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';

export interface GeminiTestOverrides {
  generateContent?: (params: { feature: string; prompt: string; isRepair: boolean }) => Promise<{
    text: string;
    inputTokens?: number;
    outputTokens?: number;
  }>;
  embedContent?: (params: { feature: string; text: string }) => Promise<number[]>;
}

let testOverrides: GeminiTestOverrides | null = null;
let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | null = null;

// Per-business sliding-window rate limiter (60s window) to protect free-tier quota.
const businessRequestTimestamps = new Map<string, number[]>();

export function setGeminiTestOverrides(overrides: GeminiTestOverrides | null): void {
  testOverrides = overrides;
}

export function clearAiRateLimiter(): void {
  businessRequestTimestamps.clear();
}

export function isAiConfigured(): boolean {
  return Boolean(testOverrides?.generateContent || (env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0));
}

function getClient(): GoogleGenAI {
  const key = env.GEMINI_API_KEY.trim();
  if (!key) {
    throw new AppError(
      503,
      'AI_NOT_CONFIGURED',
      'AI is unavailable – GEMINI_API_KEY is not configured. You can continue manually.',
      { manualFallback: true },
    );
  }
  if (!cachedClient || cachedKey !== key) {
    cachedClient = new GoogleGenAI({ apiKey: key });
    cachedKey = key;
  }
  return cachedClient;
}

function enforceBusinessRateLimit(businessId: string | null): void {
  if (!businessId || env.NODE_ENV === 'test') return;
  const now = Date.now();
  const windowMs = 60_000;
  const recent = (businessRequestTimestamps.get(businessId) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= env.AI_RATE_LIMIT_PER_MIN) {
    throw new AppError(
      429,
      'AI_RATE_LIMITED',
      `AI rate limit reached (${env.AI_RATE_LIMIT_PER_MIN}/min). Please wait a moment or reply manually.`,
      { manualFallback: true },
    );
  }
  recent.push(now);
  businessRequestTimestamps.set(businessId, recent);
}

async function logAiUsage(params: {
  businessId: string | null;
  feature: string;
  model: string;
  inputTokens?: number | null;
  outputTokens?: number | null;
  latencyMs: number;
  status: 'success' | 'error' | 'fallback' | 'rate_limited';
  errorCode?: string | null;
}): Promise<void> {
  try {
    await db.insert(aiUsageLogs).values({
      id: crypto.randomUUID(),
      businessId: params.businessId,
      feature: params.feature,
      model: params.model,
      inputTokens: params.inputTokens ?? null,
      outputTokens: params.outputTokens ?? null,
      latencyMs: Math.max(0, Math.round(params.latencyMs)),
      status: params.status,
      errorCode: params.errorCode ?? null,
    });
  } catch (err) {
    logger.warn(
      { feature: params.feature, errMessage: err instanceof Error ? err.message : 'unknown' },
      'Failed to write ai_usage_logs',
    );
  }
}

function getErrorStatus(err: unknown): number | null {
  if (typeof err === 'object' && err !== null) {
    const rec = err as { status?: unknown; code?: unknown; message?: unknown };
    if (typeof rec.status === 'number') return rec.status;
    if (typeof rec.code === 'number') return rec.code;
    if (typeof rec.message === 'string') {
      if (rec.message.includes('429') || rec.message.includes('RESOURCE_EXHAUSTED')) return 429;
      if (rec.message.includes('503') || rec.message.includes('UNAVAILABLE')) return 503;
    }
  }
  return null;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`AI_TIMEOUT after ${timeoutMs}ms`));
    }, timeoutMs);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced?.[1]) return fenced[1].trim();
  return trimmed;
}

export async function generateStructuredJson<T>(params: {
  businessId: string | null;
  feature: string;
  systemInstruction: string;
  userPrompt: string;
  responseSchema: Schema;
  zodSchema: z.ZodType<T, z.ZodTypeDef, unknown>;
  repairPromptBuilder?: (rawText: string, issue: string) => string;
  temperature?: number;
}): Promise<{ data: T; model: string; inputTokens?: number; outputTokens?: number }> {
  const started = Date.now();
  const model = env.GEMINI_MODEL;

  try {
    enforceBusinessRateLimit(params.businessId);
  } catch (err) {
    await logAiUsage({
      businessId: params.businessId,
      feature: params.feature,
      model,
      latencyMs: Date.now() - started,
      status: 'rate_limited',
      errorCode: 'AI_RATE_LIMITED',
    });
    throw err;
  }

  const callModel = async (prompt: string, isRepair: boolean) => {
    if (testOverrides?.generateContent) {
      return withTimeout(
        testOverrides.generateContent({ feature: params.feature, prompt, isRepair }),
        env.AI_TIMEOUT_MS,
      );
    }

    const client = getClient();
    const maxAttempts = 3;
    let lastErr: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await withTimeout(
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: params.systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: params.responseSchema,
              temperature: params.temperature ?? 0.2,
            },
          }),
          env.AI_TIMEOUT_MS,
        );
        return {
          text: res.text ?? '',
          inputTokens: res.usageMetadata?.promptTokenCount,
          outputTokens: res.usageMetadata?.candidatesTokenCount,
        };
      } catch (err) {
        lastErr = err;
        const status = getErrorStatus(err);
        const isTransient = status === 429 || status === 503 || (err instanceof Error && err.message.includes('fetch failed'));
        if (!isTransient || attempt === maxAttempts) {
          throw err;
        }
        await sleep(500 * Math.pow(2, attempt - 1));
      }
    }
    throw lastErr;
  };

  try {
    const first = await callModel(params.userPrompt, false);
    const parsedFirst = (() => {
      try {
        const obj: unknown = JSON.parse(extractJsonText(first.text));
        return params.zodSchema.safeParse(obj);
      } catch (e) {
        return {
          success: false as const,
          error: new z.ZodError([
            {
              code: z.ZodIssueCode.custom,
              path: [],
              message: e instanceof Error ? e.message : 'Malformed JSON',
            },
          ]),
        };
      }
    })();

    if (parsedFirst.success) {
      await logAiUsage({
        businessId: params.businessId,
        feature: params.feature,
        model,
        inputTokens: first.inputTokens ?? null,
        outputTokens: first.outputTokens ?? null,
        latencyMs: Date.now() - started,
        status: 'success',
      });
      return {
        data: parsedFirst.data,
        model,
        inputTokens: first.inputTokens,
        outputTokens: first.outputTokens,
      };
    }

    // Retry once with repair prompt if JSON or Zod validation failed.
    const issue = parsedFirst.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    const repairPrompt = params.repairPromptBuilder
      ? params.repairPromptBuilder(first.text, issue)
      : `Fix this JSON so it satisfies the schema. Issue: ${issue}\nPrevious output:\n${first.text.slice(0, 1200)}`;

    const second = await callModel(repairPrompt, true);
    const objSecond: unknown = JSON.parse(extractJsonText(second.text));
    const parsedSecond = params.zodSchema.parse(objSecond);

    await logAiUsage({
      businessId: params.businessId,
      feature: params.feature,
      model,
      inputTokens: (first.inputTokens ?? 0) + (second.inputTokens ?? 0) || null,
      outputTokens: (first.outputTokens ?? 0) + (second.outputTokens ?? 0) || null,
      latencyMs: Date.now() - started,
      status: 'success',
    });

    return {
      data: parsedSecond,
      model,
      inputTokens: second.inputTokens,
      outputTokens: second.outputTokens,
    };
  } catch (err) {
    const status = getErrorStatus(err);
    const errorCode =
      status === 429
        ? 'GEMINI_429'
        : err instanceof Error && err.message.includes('AI_TIMEOUT')
          ? 'AI_TIMEOUT'
          : err instanceof SyntaxError || err instanceof z.ZodError
            ? 'INVALID_AI_JSON'
            : err instanceof AppError
              ? err.code
              : 'GEMINI_ERROR';

    await logAiUsage({
      businessId: params.businessId,
      feature: params.feature,
      model,
      latencyMs: Date.now() - started,
      status: status === 429 ? 'rate_limited' : 'error',
      errorCode,
    });

    logger.warn({ feature: params.feature, errorCode, latencyMs: Date.now() - started }, 'Gemini generation failed');

    if (err instanceof AppError) throw err;
    if (status === 429) {
      throw new AppError(
        429,
        'AI_RATE_LIMITED',
        'AI free-tier rate limit reached. Please wait a minute or continue manually.',
        { manualFallback: true },
      );
    }
    throw new AppError(
      503,
      'AI_UNAVAILABLE',
      'AI is unavailable – you can continue manually.',
      { manualFallback: true, reason: errorCode },
    );
  }
}

export async function generateGroundedText(params: {
  businessId: string | null;
  feature: string;
  systemInstruction: string;
  userPrompt: string;
  temperature?: number;
}): Promise<{ text: string; model: string }> {
  const started = Date.now();
  const model = env.GEMINI_MODEL;

  try {
    enforceBusinessRateLimit(params.businessId);
    let text = '';
    let inputTokens: number | null = null;
    let outputTokens: number | null = null;

    if (testOverrides?.generateContent) {
      const res = await withTimeout(
        testOverrides.generateContent({
          feature: params.feature,
          prompt: params.userPrompt,
          isRepair: false,
        }),
        env.AI_TIMEOUT_MS,
      );
      text = res.text;
      inputTokens = res.inputTokens ?? null;
      outputTokens = res.outputTokens ?? null;
    } else {
      const client = getClient();
      const res = await withTimeout(
        client.models.generateContent({
          model,
          contents: params.userPrompt,
          config: {
            systemInstruction: params.systemInstruction,
            temperature: params.temperature ?? 0.1,
          },
        }),
        env.AI_TIMEOUT_MS,
      );
      text = (res.text ?? '').trim();
      inputTokens = res.usageMetadata?.promptTokenCount ?? null;
      outputTokens = res.usageMetadata?.candidatesTokenCount ?? null;
    }

    await logAiUsage({
      businessId: params.businessId,
      feature: params.feature,
      model,
      inputTokens,
      outputTokens,
      latencyMs: Date.now() - started,
      status: 'success',
    });

    return { text, model };
  } catch (err) {
    const status = getErrorStatus(err);
    await logAiUsage({
      businessId: params.businessId,
      feature: params.feature,
      model,
      latencyMs: Date.now() - started,
      status: status === 429 ? 'rate_limited' : 'error',
      errorCode: status === 429 ? 'GEMINI_429' : 'GEMINI_ERROR',
    });
    if (err instanceof AppError) throw err;
    throw new AppError(
      status === 429 ? 429 : 503,
      status === 429 ? 'AI_RATE_LIMITED' : 'AI_UNAVAILABLE',
      status === 429
        ? 'AI rate limit reached. Please retry shortly.'
        : 'AI is unavailable – please try again later.',
      { manualFallback: true },
    );
  }
}

export async function embedText(params: {
  businessId: string | null;
  feature: string;
  text: string;
}): Promise<number[]> {
  const started = Date.now();
  const model = env.GEMINI_EMBEDDING_MODEL;

  try {
    let values: number[] | undefined;
    if (testOverrides?.embedContent) {
      values = await testOverrides.embedContent({ feature: params.feature, text: params.text });
    } else {
      const client = getClient();
      const maxAttempts = 3;
      let lastErr: unknown;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          const res = await withTimeout(
            client.models.embedContent({
              model,
              contents: params.text,
              config: {
                outputDimensionality: env.EMBEDDING_DIM,
              },
            }),
            env.AI_TIMEOUT_MS,
          );
          values = res.embeddings?.[0]?.values;
          break;
        } catch (err) {
          lastErr = err;
          const status = getErrorStatus(err);
          if ((status !== 429 && status !== 503) || attempt === maxAttempts) {
            throw err;
          }
          await sleep(400 * Math.pow(2, attempt - 1));
        }
      }
      if (!values && lastErr) throw lastErr;
    }

    if (!values || values.length !== env.EMBEDDING_DIM) {
      throw new AppError(
        503,
        'INVALID_EMBEDDING_DIM',
        `Expected embedding dimension ${env.EMBEDDING_DIM}, got ${values?.length ?? 0}.`,
      );
    }

    await logAiUsage({
      businessId: params.businessId,
      feature: params.feature,
      model,
      latencyMs: Date.now() - started,
      status: 'success',
    });

    return values;
  } catch (err) {
    const status = getErrorStatus(err);
    await logAiUsage({
      businessId: params.businessId,
      feature: params.feature,
      model,
      latencyMs: Date.now() - started,
      status: status === 429 ? 'rate_limited' : 'error',
      errorCode: status === 429 ? 'GEMINI_429' : 'EMBEDDING_ERROR',
    });
    if (err instanceof AppError) throw err;
    throw new AppError(
      status === 429 ? 429 : 503,
      'EMBEDDING_UNAVAILABLE',
      'Embedding service is currently unavailable.',
    );
  }
}
