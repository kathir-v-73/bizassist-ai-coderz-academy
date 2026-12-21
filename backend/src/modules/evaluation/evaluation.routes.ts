import { Router } from 'express';
import { z } from 'zod';
import { getLatestEvaluation, runEvaluation } from '../../eval/evalService.js';
import { requireAuth } from '../../middleware/auth.js';

const runSchema = z.object({
  limit: z.coerce.number().int().min(1).max(35).default(10),
});

export const evaluationRouter = Router();

evaluationRouter.use(requireAuth);

evaluationRouter.get('/results', async (_req, res, next) => {
  try {
    const data = await getLatestEvaluation();
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

evaluationRouter.post('/run', async (req, res, next) => {
  try {
    const parsed = runSchema.parse(req.body ?? {});
    const run = await runEvaluation({
      businessId: req.auth!.businessId,
      limit: parsed.limit,
    });
    res.status(201).json({ run });
  } catch (err) {
    next(err);
  }
});
