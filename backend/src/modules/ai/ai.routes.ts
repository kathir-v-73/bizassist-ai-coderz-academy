import crypto from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { classifyEnquiry } from '../../ai/classifier.service.js';
import { generatePromotionDraft } from '../../ai/promotion.service.js';
import { askBusiness } from '../../ai/rag.service.js';
import { generateReplyForEnquiry } from '../../ai/reply.service.js';
import { db } from '../../db/client.js';
import { businesses, products, promotionalDrafts } from '../../db/schema.js';
import { requireAuth } from '../../middleware/auth.js';
import { feedbackModuleService } from '../feedback/feedback.service.js';

const classifySchema = z.object({
  enquiryId: z.string().uuid(),
});

const generateReplySchema = z.object({
  enquiryId: z.string().uuid(),
  language: z.enum(['english', 'tamil', 'tanglish', 'other']).optional(),
  instruction: z.string().trim().max(300).optional(),
});

const askBusinessSchema = z.object({
  question: z.string().trim().min(2, 'Please enter a question').max(1000),
});

const generatePromotionSchema = z.object({
  productId: z.string().uuid().nullable().optional(),
  productName: z.string().trim().max(180).optional(),
  details: z.string().trim().max(1000).optional(),
  verifiedDiscount: z.string().trim().max(120).nullable().optional(),
  targetAudience: z.string().trim().min(2).max(160).default('Local homeowners & plumbers'),
  language: z.enum(['english', 'tamil', 'tanglish']).default('english'),
  contentType: z
    .enum([
      'whatsapp_promo',
      'product_description',
      'social_caption',
      'festival_offer',
      'customer_announcement',
    ])
    .default('whatsapp_promo'),
  tone: z.string().trim().min(2).max(64).default('friendly and clear'),
  saveDraft: z.boolean().default(true),
});

export const aiRouter = Router();

aiRouter.use(requireAuth);

aiRouter.post('/classify', async (req, res, next) => {
  try {
    const parsed = classifySchema.parse(req.body);
    const result = await classifyEnquiry(req.auth!.businessId, parsed.enquiryId);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

aiRouter.post('/generate-reply', async (req, res, next) => {
  try {
    const parsed = generateReplySchema.parse(req.body);
    const result = await generateReplyForEnquiry({
      businessId: req.auth!.businessId,
      enquiryId: parsed.enquiryId,
      language: parsed.language,
      instruction: parsed.instruction,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

aiRouter.post('/ask-business', async (req, res, next) => {
  try {
    const parsed = askBusinessSchema.parse(req.body);
    const result = await askBusiness(req.auth!.businessId, parsed.question);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

aiRouter.post('/analyse-feedback', async (req, res, next) => {
  try {
    const result = await feedbackModuleService.analyzePending(req.auth!.businessId);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

aiRouter.post('/generate-promotion', async (req, res, next) => {
  try {
    const parsed = generatePromotionSchema.parse(req.body);
    const businessId = req.auth!.businessId;

    const bizRows = await db
      .select({ name: businesses.name })
      .from(businesses)
      .where(eq(businesses.id, businessId))
      .limit(1);
    const businessName = bizRows[0]?.name ?? req.auth!.businessName;

    let productName = parsed.productName?.trim() || 'Our Store Collection';
    let productDetails = parsed.details?.trim() || 'Quality local supply.';
    let verifiedPrice: string | null = null;

    if (parsed.productId) {
      // Strictly exclude purchasePrice!
      const prodRows = await db
        .select({
          name: products.name,
          category: products.category,
          description: products.description,
          sellingPrice: products.sellingPrice,
          stockQuantity: products.stockQuantity,
          isAvailable: products.isAvailable,
        })
        .from(products)
        .where(and(eq(products.id, parsed.productId), eq(products.businessId, businessId)))
        .limit(1);
      const prod = prodRows[0];
      if (prod) {
        productName = prod.name;
        verifiedPrice = prod.sellingPrice;
        productDetails = [
          prod.description || `${prod.category} product`,
          prod.isAvailable && prod.stockQuantity > 0
            ? `Currently in stock (${prod.stockQuantity} units).`
            : 'Availability to be confirmed.',
          parsed.details?.trim() || '',
        ]
          .filter(Boolean)
          .join(' ');
      }
    }

    const generated = await generatePromotionDraft({
      businessId,
      businessName,
      productName,
      productDetails,
      verifiedPrice,
      verifiedDiscount: parsed.verifiedDiscount,
      targetAudience: parsed.targetAudience,
      language: parsed.language,
      contentType: parsed.contentType,
      tone: parsed.tone,
    });

    let savedDraft = null;
    if (parsed.saveDraft) {
      const id = crypto.randomUUID();
      await db.insert(promotionalDrafts).values({
        id,
        businessId,
        productId: parsed.productId ?? null,
        title: generated.title,
        contentType: parsed.contentType,
        targetAudience: parsed.targetAudience,
        language: parsed.language,
        tone: parsed.tone,
        verifiedDiscount: parsed.verifiedDiscount?.trim() || null,
        draftText: generated.draft_text,
        createdBy: req.auth!.userId,
      });
      const rows = await db
        .select()
        .from(promotionalDrafts)
        .where(and(eq(promotionalDrafts.id, id), eq(promotionalDrafts.businessId, businessId)))
        .limit(1);
      savedDraft = rows[0] ?? null;
    }

    res.status(201).json({
      title: generated.title,
      draftText: generated.draft_text,
      draft: savedDraft,
    });
  } catch (err) {
    next(err);
  }
});
