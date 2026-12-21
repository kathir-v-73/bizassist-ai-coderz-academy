import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { feedbackModuleService } from './feedback.service.js';

const createFeedbackSchema = z.object({
  customerName: z.string().trim().max(120).nullable().optional(),
  message: z.string().trim().min(3).max(4000).optional(),
  bulkText: z.string().trim().min(3).max(15000).optional(),
  source: z.string().trim().max(64).default('manual'),
  rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  analyzeNow: z.boolean().default(true),
});

export const feedbackRouter = Router();

feedbackRouter.use(requireAuth);

feedbackRouter.get('/', async (req, res, next) => {
  try {
    const data = await feedbackModuleService.listWithAggregates(req.auth!.businessId);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

feedbackRouter.post('/', async (req, res, next) => {
  try {
    const parsed = createFeedbackSchema.parse(req.body);
    const items: Array<{
      customerName?: string | null;
      message: string;
      source?: string;
      rating?: number | null;
    }> = [];

    if (parsed.bulkText) {
      for (const line of parsed.bulkText.split(/\r?\n/)) {
        const trimmed = line.replace(/^[-*\d.)\s]+/, '').trim();
        if (trimmed.length >= 3) {
          items.push({ message: trimmed, source: parsed.source });
        }
      }
    } else if (parsed.message) {
      items.push({
        customerName: parsed.customerName ?? null,
        message: parsed.message,
        source: parsed.source,
        rating: parsed.rating ?? null,
      });
    }

    if (items.length === 0) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Provide either a feedback message or one or more lines in bulkText.',
        },
      });
      return;
    }

    const created = await feedbackModuleService.createAndAnalyze({
      businessId: req.auth!.businessId,
      items: items.slice(0, 20),
      analyzeNow: parsed.analyzeNow,
    });
    res.status(201).json({ created });
  } catch (err) {
    next(err);
  }
});

feedbackRouter.delete('/:id', requireRole('owner'), async (req, res, next) => {
  try {
    await feedbackModuleService.remove(req.auth!.businessId, String(req.params.id ?? ''));
    res.status(200).json({ ok: true });
  } catch (err) {
    next(err);
  }
});
