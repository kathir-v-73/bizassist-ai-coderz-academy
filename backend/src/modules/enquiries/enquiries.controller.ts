import type { NextFunction, Request, Response } from 'express';
import {
  approveReplySchema,
  bulkStatusSchema,
  createEnquirySchema,
  createManualReplySchema,
  editReplySchema,
  listEnquiriesQuerySchema,
  updateEnquirySchema,
} from './enquiries.schemas.js';
import { enquiriesService } from './enquiries.service.js';

export const enquiriesController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = listEnquiriesQuerySchema.parse(req.query);
      const result = await enquiriesService.list(req.auth!.businessId, query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const detail = await enquiriesService.getDetail(
        req.auth!.businessId,
        String(req.params.id ?? ''),
      );
      res.status(200).json(detail);
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = createEnquirySchema.parse(req.body);
      const enquiry = await enquiriesService.create(
        req.auth!.businessId,
        req.auth!.userId,
        input,
      );
      res.status(201).json({ enquiry });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = updateEnquirySchema.parse(req.body);
      const enquiry = await enquiriesService.update(
        req.auth!.businessId,
        req.auth!.userId,
        String(req.params.id ?? ''),
        input,
      );
      res.status(200).json({ enquiry });
    } catch (err) {
      next(err);
    }
  },

  async bulkStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = bulkStatusSchema.parse(req.body);
      await enquiriesService.bulkUpdateStatus(
        req.auth!.businessId,
        req.auth!.userId,
        parsed.ids,
        parsed.status,
      );
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await enquiriesService.remove(
        req.auth!.businessId,
        req.auth!.userId,
        String(req.params.id ?? ''),
      );
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  },

  async createManualReply(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = createManualReplySchema.parse(req.body);
      const reply = await enquiriesService.createManualReply(
        req.auth!.businessId,
        req.auth!.userId,
        String(req.params.id ?? ''),
        input.draftText,
        input.language,
        input.approveImmediately,
      );
      res.status(201).json({ reply });
    } catch (err) {
      next(err);
    }
  },

  async editReply(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = editReplySchema.parse(req.body);
      const reply = await enquiriesService.editReply(
        req.auth!.businessId,
        String(req.params.id ?? ''),
        input.editedText,
      );
      res.status(200).json({ reply });
    } catch (err) {
      next(err);
    }
  },

  async approveReply(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = approveReplySchema.parse(req.body ?? {});
      const reply = await enquiriesService.approveReply(
        req.auth!.businessId,
        req.auth!.userId,
        String(req.params.id ?? ''),
        input.editedText,
        input.enquiryStatus,
      );
      res.status(200).json({ reply });
    } catch (err) {
      next(err);
    }
  },

  async rejectReply(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const reply = await enquiriesService.rejectReply(
        req.auth!.businessId,
        req.auth!.userId,
        String(req.params.id ?? ''),
      );
      res.status(200).json({ reply });
    } catch (err) {
      next(err);
    }
  },
};
