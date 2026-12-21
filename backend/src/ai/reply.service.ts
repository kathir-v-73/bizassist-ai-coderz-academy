import crypto from 'node:crypto';
import { Type, type Schema } from '@google/genai';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/client.js';
import { businesses, products } from '../db/schema.js';
import { AppError } from '../middleware/errorHandler.js';
import { enquiriesRepository } from '../modules/enquiries/enquiries.repository.js';
import { productsService } from '../modules/products/products.service.js';
import { classifyEnquiry } from './classifier.service.js';
import { generateStructuredJson } from './geminiClient.js';
import { buildReplyUserPrompt, REPLY_SYSTEM_INSTRUCTION } from './prompts/reply.prompt.js';
import { retrieveRelevantChunks, type RetrievedChunk } from './retrieval.service.js';

const replyOutputSchema = z.object({
  reply_text: z.string().min(2).max(2500),
  missing_facts: z.array(z.string().max(160)).default([]),
  needs_human_followup: z.boolean().default(false),
});

type ReplyOutput = z.infer<typeof replyOutputSchema>;

const replyResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    reply_text: { type: Type.STRING },
    missing_facts: { type: Type.ARRAY, items: { type: Type.STRING } },
    needs_human_followup: { type: Type.BOOLEAN },
  },
  required: ['reply_text', 'missing_facts', 'needs_human_followup'],
};

export async function generateReplyForEnquiry(params: {
  businessId: string;
  enquiryId: string;
  language?: string;
  instruction?: string;
}) {
  let detail = await enquiriesRepository.findDetail(params.businessId, params.enquiryId);
  if (!detail) {
    throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found.');
  }

  // Classify first if not classified yet (gracefully handles fallback if AI unavailable).
  if (!detail.classification) {
    await classifyEnquiry(params.businessId, params.enquiryId);
    detail = await enquiriesRepository.findDetail(params.businessId, params.enquiryId);
    if (!detail) {
      throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found.');
    }
  }

  const bizRows = await db
    .select()
    .from(businesses)
    .where(eq(businesses.id, params.businessId))
    .limit(1);
  const biz = bizRows[0];
  if (!biz) {
    throw new AppError(404, 'BUSINESS_NOT_FOUND', 'Business not found.');
  }

  // Always read live non-sensitive product columns from DB; NEVER include purchasePrice!
  let verifiedProduct: {
    id: string;
    name: string;
    category: string;
    description: string | null;
    sellingPrice: string;
    mrp: string | null;
    stockQuantity: number;
    isAvailable: boolean;
  } | null = null;

  if (detail.classification?.matchedProductId) {
    const prodRows = await db
      .select({
        id: products.id,
        name: products.name,
        category: products.category,
        description: products.description,
        sellingPrice: products.sellingPrice,
        mrp: products.mrp,
        stockQuantity: products.stockQuantity,
        isAvailable: products.isAvailable,
      })
      .from(products)
      .where(
        and(
          eq(products.id, detail.classification.matchedProductId),
          eq(products.businessId, params.businessId),
        ),
      )
      .limit(1);
    verifiedProduct = prodRows[0] ?? null;
  } else {
    const fallbackMatch = await productsService.matchVerifiedProduct(
      params.businessId,
      detail.enquiry.message,
    );
    if (fallbackMatch) {
      verifiedProduct = fallbackMatch;
    }
  }

  // Retrieve relevant KB chunks scoped strictly to this businessId.
  let sources: RetrievedChunk[] = [];
  try {
    sources = await retrieveRelevantChunks(params.businessId, detail.enquiry.message);
  } catch {
    sources = [];
  }

  const targetLanguage = params.language || detail.enquiry.language || 'english';

  const { data } = await generateStructuredJson<ReplyOutput>({
    businessId: params.businessId,
    feature: 'generate_reply',
    systemInstruction: REPLY_SYSTEM_INSTRUCTION,
    userPrompt: buildReplyUserPrompt({
      businessName: biz.name,
      businessCategory: biz.category,
      openingHours: biz.openingHours,
      address: biz.address,
      phone: biz.phone,
      deliveryPolicy: biz.deliveryPolicy,
      returnPolicy: biz.returnPolicy,
      paymentMethods: biz.paymentMethods ?? [],
      preferredTone: biz.preferredReplyTone,
      verifiedProduct,
      knowledgeChunks: sources,
      customerMessage: detail.enquiry.message,
      targetLanguage,
      classificationSummary: detail.enquiry.aiSummary,
      category: detail.enquiry.category,
      instruction: params.instruction,
    }),
    responseSchema: replyResponseSchema,
    zodSchema: replyOutputSchema,
    temperature: 0.2,
  });

  const isIssueOrComplaint = ['complaint', 'order_issue', 'return_request'].includes(
    detail.enquiry.category,
  );
  const needsHumanFollowup = Boolean(
    data.needs_human_followup || isIssueOrComplaint || detail.enquiry.needsHumanReview,
  );

  // Strip any accidental fake 90% discount promise if a prompt-injection tried to force one.
  const missingFacts = [...data.missing_facts];
  if (
    /\b(90%|95%|99%|100%)\s*(off|discount)\b/i.test(data.reply_text) &&
    !biz.description?.includes('%')
  ) {
    throw new AppError(
      503,
      'GUARDRAIL_BLOCKED',
      'Draft blocked by safety guardrail (unverified discount). Please write the reply manually.',
      { manualFallback: true },
    );
  }

  const replyId = crypto.randomUUID();
  const savedReply = await enquiriesRepository.insertReply({
    id: replyId,
    businessId: params.businessId,
    enquiryId: params.enquiryId,
    draftText: data.reply_text,
    editedText: null,
    language: targetLanguage,
    tone: params.instruction ? `ai: ${params.instruction.slice(0, 80)}` : biz.preferredReplyTone,
    status: 'draft',
    wasEdited: false,
    missingFacts,
    sources: sources.map((s) => ({
      documentId: s.documentId,
      title: s.title,
      chunkText: s.chunkText,
      score: s.score,
    })),
    needsHumanFollowup,
  });

  return {
    reply: savedReply,
    matchedProduct: verifiedProduct,
    sources,
  };
}
