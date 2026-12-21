import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { businessController } from './business.controller.js';

export const businessRouter = Router();

businessRouter.use(requireAuth);

businessRouter.get('/', businessController.get);
businessRouter.post('/', requireRole('owner'), businessController.update);
businessRouter.put('/', requireRole('owner'), businessController.update);

businessRouter.get('/members', requireRole('owner'), businessController.listMembers);
businessRouter.post('/members', requireRole('owner'), businessController.addMember);
businessRouter.delete('/members/:id', requireRole('owner'), businessController.removeMember);
