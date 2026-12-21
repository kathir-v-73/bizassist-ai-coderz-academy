import { Router } from 'express';
import { env } from '../../config/env.js';
import { seedDemoBusiness } from '../../db/seed.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';

export const devRouter = Router();

devRouter.post('/reset-demo', requireAuth, requireRole('owner'), async (_req, res, next) => {
  try {
    if (env.NODE_ENV === 'production') {
      throw new AppError(403, 'DISABLED_IN_PRODUCTION', 'Demo reset is disabled in production.');
    }
    const businessId = await seedDemoBusiness({ forceReset: true });
    res.status(200).json({ ok: true, businessId, message: 'Demo sample data has been reset.' });
  } catch (err) {
    next(err);
  }
});
