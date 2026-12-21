import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { enquiriesController } from './enquiries.controller.js';

export const enquiriesRouter = Router();

enquiriesRouter.use(requireAuth);

enquiriesRouter.get('/', enquiriesController.list);
enquiriesRouter.patch('/bulk-status', enquiriesController.bulkStatus);
enquiriesRouter.get('/:id', enquiriesController.getById);
enquiriesRouter.post('/', enquiriesController.create);
enquiriesRouter.put('/:id', enquiriesController.update);
enquiriesRouter.delete('/:id', requireRole('owner'), enquiriesController.remove);
enquiriesRouter.post('/:id/replies', enquiriesController.createManualReply);
