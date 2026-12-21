import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../db/client.js';
import { promotionalDrafts } from '../../db/schema.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';

const CONTENT_TYPES = [
  'whatsapp_promo',
  'product_description',
  'social_caption',
  'festival_offer',
  'customer_announcement',
] as const;

const createPromotionSchema = z.object({
  productId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(2).max(180),
  contentType: z.enum(CONTENT_TYPES),
  targetAudience: z.string().trim().min(2).max(160).default('Local customers'),
  language: z.string().trim().min(2).max(32).default('english'),
  tone: z.string().trim().min(2).max(64).default('warm and clear'),
  verifiedDiscount: z.string().trim().max(120).nullable().optional(),
  draftText: z.string().trim().min(5).max(4000),
});

const updatePromotionSchema = createPromotionSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  'At least one field is required',
);

export const promotionsRouter = Router();

promotionsRouter.use(requireAuth);

promotionsRouter.get('/', async (req, res, next) => {
  try {
    const items = await db
      .select()
      .from(promotionalDrafts)
      .where(eq(promotionalDrafts.businessId, req.auth!.businessId))
      .orderBy(desc(promotionalDrafts.updatedAt));
    res.status(200).json({ items });
  } catch (err) {
    next(err);
  }
});

promotionsRouter.post('/', async (req, res, next) => {
  try {
    const input = createPromotionSchema.parse(req.body);
    const id = crypto.randomUUID();
    await db.insert(promotionalDrafts).values({
      id,
      businessId: req.auth!.businessId,
      productId: input.productId ?? null,
      title: input.title,
      contentType: input.contentType,
      targetAudience: input.targetAudience,
      language: input.language,
      tone: input.tone,
      verifiedDiscount: input.verifiedDiscount || null,
      draftText: input.draftText,
      createdBy: req.auth!.userId,
    });
    const rows = await db
      .select()
      .from(promotionalDrafts)
      .where(and(eq(promotionalDrafts.id, id), eq(promotionalDrafts.businessId, req.auth!.businessId)))
      .limit(1);
    res.status(201).json({ draft: rows[0] });
  } catch (err) {
    next(err);
  }
});

promotionsRouter.put('/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id ?? '');
    const existing = await db
      .select({ id: promotionalDrafts.id })
      .from(promotionalDrafts)
      .where(and(eq(promotionalDrafts.id, id), eq(promotionalDrafts.businessId, req.auth!.businessId)))
      .limit(1);
    if (!existing[0]) {
      throw new AppError(404, 'DRAFT_NOT_FOUND', 'Promotional draft not found.');
    }

    const input = updatePromotionSchema.parse(req.body);
    await db
      .update(promotionalDrafts)
      .set(input)
      .where(and(eq(promotionalDrafts.id, id), eq(promotionalDrafts.businessId, req.auth!.businessId)));

    const rows = await db
      .select()
      .from(promotionalDrafts)
      .where(and(eq(promotionalDrafts.id, id), eq(promotionalDrafts.businessId, req.auth!.businessId)))
      .limit(1);
    res.status(200).json({ draft: rows[0] });
  } catch (err) {
    next(err);
  }
});

promotionsRouter.delete('/:id', requireRole('owner'), async (req, res, next) => {
  try {
    const id = String(req.params.id ?? '');
    const existing = await db
      .select({ id: promotionalDrafts.id })
      .from(promotionalDrafts)
      .where(and(eq(promotionalDrafts.id, id), eq(promotionalDrafts.businessId, req.auth!.businessId)))
      .limit(1);
    if (!existing[0]) {
      throw new AppError(404, 'DRAFT_NOT_FOUND', 'Promotional draft not found.');
    }
    await db
      .delete(promotionalDrafts)
      .where(and(eq(promotionalDrafts.id, id), eq(promotionalDrafts.businessId, req.auth!.businessId)));
    res.status(200).json({ ok: true });
  } catch (err) {
    next(err);
  }
});
