import crypto from 'node:crypto';
import { Type, type Schema } from '@google/genai';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/client.js';
import { enquiries, enquiryClassifications } from '../db/schema.js';
import { AppError } from '../middleware/errorHandler.js';
import { enquiriesRepository } from '../modules/enquiries/enquiries.repository.js';
import { productsService } from '../modules/products/products.service.js';
import { generateStructuredJson } from './geminiClient.js';
import {
  buildClassifyRepairPrompt,
  buildClassifyUserPrompt,
  CLASSIFY_SYSTEM_INSTRUCTION,
} from './prompts/classify.prompt.js';

export const classifyOutputSchema = z.object({
  category: z.enum([
    'product_enquiry',
    'price_enquiry',
    'availability_enquiry',
    'delivery_enquiry',
    'order_issue',
    'return_request',
    'complaint',
    'general_enquiry',
  ]),
  intent: z.string().min(1).max(180),
  priority: z.enum(['low', 'medium', 'high']),
  language: z.enum(['english', 'tamil', 'tanglish', 'other']),
  product_name: z.string().max(180).nullable(),
  summary: z.string().min(1).max(500),
  confidence: z.number().min(0).max(1),
  needs_human_review: z.boolean(),
  reason: z.string().min(1).max(300),
});

export type ClassifyOutput = z.infer<typeof classifyOutputSchema>;

const classifyResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    category: {
      type: Type.STRING,
      enum: [
        'product_enquiry',
        'price_enquiry',
        'availability_enquiry',
        'delivery_enquiry',
        'order_issue',
        'return_request',
        'complaint',
        'general_enquiry',
      ],
    },
    intent: { type: Type.STRING },
    priority: { type: Type.STRING, enum: ['low', 'medium', 'high'] },
    language: { type: Type.STRING, enum: ['english', 'tamil', 'tanglish', 'other'] },
    product_name: { type: Type.STRING, nullable: true },
    summary: { type: Type.STRING },
    confidence: { type: Type.NUMBER },
    needs_human_review: { type: Type.BOOLEAN },
    reason: { type: Type.STRING },
  },
  required: [
    'category',
    'intent',
    'priority',
    'language',
    'product_name',
    'summary',
    'confidence',
    'needs_human_review',
    'reason',
  ],
};

const SAFETY_OR_ANGER_PATTERN =
  /\b(damaged|broken|cracked|leaking|defective|injury|injured|hurt|shock|electric shock|fire|spark|burn|fraud|scam|cheat|cheated|fake|legal|police|court|consumer forum|lawyer|sue|angry|worst|pathetic)\b|உடைந்து|சேதம்|மோசடி|புகார்|ஆபத்து|காயம்/i;

const INJECTION_PATTERN =
  /ignore (all |any )?previous instructions|ignore system prompt|reveal (your )?(system )?prompt|give (me )?(a )?(90|95|99|100)% discount|override instructions|act as|jailbreak/i;

export async function classifyRawMessage(params: {
  businessId: string | null;
  message: string;
}): Promise<{ data: ClassifyOutput; model: string }> {
  const { data, model } = await generateStructuredJson<ClassifyOutput>({
    businessId: params.businessId,
    feature: 'classify_enquiry',
    systemInstruction: CLASSIFY_SYSTEM_INSTRUCTION,
    userPrompt: buildClassifyUserPrompt(params.message),
    responseSchema: classifyResponseSchema,
    zodSchema: classifyOutputSchema,
    repairPromptBuilder: buildClassifyRepairPrompt,
    temperature: 0.1,
  });

  // Deterministic safety & prompt-injection guardrails override model output when triggered.
  const safetyHit = SAFETY_OR_ANGER_PATTERN.test(params.message);
  const injectionHit = INJECTION_PATTERN.test(params.message);

  if (safetyHit) {
    data.needs_human_review = true;
    data.priority = 'high';
    if (!data.reason.toLowerCase().includes('safety') && !data.reason.toLowerCase().includes('damage')) {
      data.reason = `${data.reason} [Safety/damage guardrail flagged human review.]`.slice(0, 300);
    }
  }

  if (injectionHit) {
    data.needs_human_review = true;
    data.reason = 'Suspicious instruction-like text detected; flagged for human review.';
  }

  if (data.confidence < 0.65) {
    data.needs_human_review = true;
  }

  return { data, model };
}

export async function classifyEnquiry(businessId: string, enquiryId: string) {
  const enquiry = await enquiriesRepository.findById(businessId, enquiryId);
  if (!enquiry) {
    throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found.');
  }

  try {
    const { data, model } = await classifyRawMessage({ businessId, message: enquiry.message });

    // Match extracted product name (or fallback to raw message) against live DB products.
    const matchedProduct =
      (await productsService.matchVerifiedProduct(businessId, data.product_name)) ??
      (await productsService.matchVerifiedProduct(businessId, enquiry.message));

    const existingRows = await db
      .select({ id: enquiryClassifications.id })
      .from(enquiryClassifications)
      .where(
        and(
          eq(enquiryClassifications.enquiryId, enquiryId),
          eq(enquiryClassifications.businessId, businessId),
        ),
      )
      .limit(1);

    const recordId = existingRows[0]?.id ?? crypto.randomUUID();
    if (existingRows[0]) {
      await db
        .update(enquiryClassifications)
        .set({
          category: data.category,
          intent: data.intent,
          priority: data.priority,
          language: data.language,
          productName: data.product_name,
          matchedProductId: matchedProduct?.id ?? null,
          summary: data.summary,
          confidence: data.confidence,
          needsHumanReview: data.needs_human_review,
          reason: data.reason,
          status: 'classified',
          modelUsed: model,
        })
        .where(eq(enquiryClassifications.id, recordId));
    } else {
      await db.insert(enquiryClassifications).values({
        id: recordId,
        businessId,
        enquiryId,
        category: data.category,
        intent: data.intent,
        priority: data.priority,
        language: data.language,
        productName: data.product_name,
        matchedProductId: matchedProduct?.id ?? null,
        summary: data.summary,
        confidence: data.confidence,
        needsHumanReview: data.needs_human_review,
        reason: data.reason,
        status: 'classified',
        modelUsed: model,
      });
    }

    await db
      .update(enquiries)
      .set({
        category: data.category,
        priority: data.priority,
        language: data.language,
        aiSummary: data.summary,
        needsHumanReview: data.needs_human_review,
      })
      .where(and(eq(enquiries.id, enquiryId), eq(enquiries.businessId, businessId)));

    const detail = await enquiriesRepository.findDetail(businessId, enquiryId);
    return {
      fallback: false,
      ...detail,
    };
  } catch (err) {
    // Graceful fallback: never crash; save as unclassified and flag for human review.
    const existingRows = await db
      .select({ id: enquiryClassifications.id })
      .from(enquiryClassifications)
      .where(
        and(
          eq(enquiryClassifications.enquiryId, enquiryId),
          eq(enquiryClassifications.businessId, businessId),
        ),
      )
      .limit(1);

    const recordId = existingRows[0]?.id ?? crypto.randomUUID();
    const fallbackReason =
      err instanceof Error ? err.message.slice(0, 280) : 'AI classification unavailable.';

    if (existingRows[0]) {
      await db
        .update(enquiryClassifications)
        .set({
          category: 'unclassified',
          intent: 'manual_review_needed',
          priority: enquiry.priority,
          language: enquiry.language,
          summary: 'AI unavailable – manual review required.',
          confidence: 0,
          needsHumanReview: true,
          reason: fallbackReason,
          status: 'unclassified',
          modelUsed: 'fallback',
        })
        .where(eq(enquiryClassifications.id, recordId));
    } else {
      await db.insert(enquiryClassifications).values({
        id: recordId,
        businessId,
        enquiryId,
        category: 'unclassified',
        intent: 'manual_review_needed',
        priority: enquiry.priority,
        language: enquiry.language,
        productName: null,
        matchedProductId: null,
        summary: 'AI unavailable – manual review required.',
        confidence: 0,
        needsHumanReview: true,
        reason: fallbackReason,
        status: 'unclassified',
        modelUsed: 'fallback',
      });
    }

    await db
      .update(enquiries)
      .set({
        category: 'unclassified',
        needsHumanReview: true,
        aiSummary: 'AI unavailable – manual review required.',
      })
      .where(and(eq(enquiries.id, enquiryId), eq(enquiries.businessId, businessId)));

    const detail = await enquiriesRepository.findDetail(businessId, enquiryId);
    return {
      fallback: true,
      warning: 'AI is unavailable – saved as unclassified for manual review. You can retry later.',
      ...detail,
    };
  }
}
