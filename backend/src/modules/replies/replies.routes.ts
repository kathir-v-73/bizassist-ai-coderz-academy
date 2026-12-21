import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { enquiriesController } from '../enquiries/enquiries.controller.js';

export const repliesRouter = Router();

repliesRouter.use(requireAuth);

repliesRouter.put('/:id', enquiriesController.editReply);
repliesRouter.post('/:id/approve', enquiriesController.approveReply);
repliesRouter.post('/:id/reject', enquiriesController.rejectReply);
