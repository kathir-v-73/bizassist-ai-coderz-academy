import type { NextFunction, Request, Response } from 'express';
import { addMemberSchema, updateBusinessSchema } from './business.schemas.js';
import { businessService } from './business.service.js';

export const businessController = {
  async get(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const business = await businessService.getBusiness(req.auth!.businessId);
      res.status(200).json({ business });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = updateBusinessSchema.parse(req.body);
      const business = await businessService.updateBusiness(
        req.auth!.businessId,
        req.auth!.userId,
        parsed,
      );
      res.status(200).json({ business });
    } catch (err) {
      next(err);
    }
  },

  async listMembers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const members = await businessService.listMembers(req.auth!.businessId);
      res.status(200).json({ members });
    } catch (err) {
      next(err);
    }
  },

  async addMember(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = addMemberSchema.parse(req.body);
      const member = await businessService.addMember(
        req.auth!.businessId,
        req.auth!.userId,
        parsed,
      );
      res.status(201).json({ member });
    } catch (err) {
      next(err);
    }
  },

  async removeMember(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const memberId = String(req.params.id ?? '');
      await businessService.removeMember(req.auth!.businessId, req.auth!.userId, memberId);
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
};
