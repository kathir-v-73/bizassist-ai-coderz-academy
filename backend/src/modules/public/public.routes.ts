import { eq } from 'drizzle-orm';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { db } from '../../db/client.js';
import { businesses } from '../../db/schema.js';
import { AppError } from '../../middleware/errorHandler.js';
import { enquiriesService } from '../enquiries/enquiries.service.js';

const publicEnquirySchema = z.object({
  customerName: z.string().trim().min(1, 'Name is required').max(120),
  customerContact: z.string().trim().min(5, 'Phone or contact is required').max(120),
  message: z.string().trim().min(5, 'Please describe your enquiry').max(2000),
  // Honeypot anti-spam field: real users leave this blank.
  website: z.string().optional(),
});

const publicSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === 'test' ? 200 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many enquiries submitted. Please try again later.',
    },
  },
});

export const publicRouter = Router();

publicRouter.get('/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug ?? '').trim().toLowerCase();
    const rows = await db
      .select({
        name: businesses.name,
        slug: businesses.slug,
        category: businesses.category,
        description: businesses.description,
        openingHours: businesses.openingHours,
        address: businesses.address,
        supportedLanguages: businesses.supportedLanguages,
        isSampleData: businesses.isSampleData,
      })
      .from(businesses)
      .where(eq(businesses.slug, slug))
      .limit(1);

    const business = rows[0];
    if (!business) {
      throw new AppError(404, 'BUSINESS_NOT_FOUND', 'Business page not found.');
    }

    res.status(200).json({ business });
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/:slug/enquiries', publicSubmitLimiter, async (req, res, next) => {
  try {
    const parsed = publicEnquirySchema.parse(req.body);

    // Honeypot check: silently pretend success without saving bot spam.
    if (parsed.website && parsed.website.trim().length > 0) {
      res.status(201).json({
        ok: true,
        message: 'Thank you! Your enquiry has been received.',
      });
      return;
    }

    const slug = String(req.params.slug ?? '').trim().toLowerCase();
    const rows = await db
      .select({ id: businesses.id, name: businesses.name })
      .from(businesses)
      .where(eq(businesses.slug, slug))
      .limit(1);

    const biz = rows[0];
    if (!biz) {
      throw new AppError(404, 'BUSINESS_NOT_FOUND', 'Business page not found.');
    }

    await enquiriesService.create(biz.id, null, {
      customerName: parsed.customerName,
      customerContact: parsed.customerContact,
      message: parsed.message,
      source: 'public_form',
    });

    res.status(201).json({
      ok: true,
      message: `Thank you! Your enquiry has been sent to ${biz.name}.`,
    });
  } catch (err) {
    next(err);
  }
});
