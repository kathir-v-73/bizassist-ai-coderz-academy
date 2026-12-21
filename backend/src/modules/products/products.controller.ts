import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler.js';
import {
  createProductSchema,
  listProductsQuerySchema,
  updateProductSchema,
} from './products.schemas.js';
import { productsService } from './products.service.js';

export const productsController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = listProductsQuerySchema.parse(req.query);
      const data = await productsService.list(req.auth!.businessId, req.auth!.role, query);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const product = await productsService.getById(
        req.auth!.businessId,
        req.auth!.role,
        String(req.params.id ?? ''),
      );
      res.status(200).json({ product });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = createProductSchema.parse(req.body);
      const product = await productsService.create(
        req.auth!.businessId,
        req.auth!.userId,
        req.auth!.role,
        input,
      );
      res.status(201).json({ product });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = updateProductSchema.parse(req.body);
      const product = await productsService.update(
        req.auth!.businessId,
        req.auth!.userId,
        req.auth!.role,
        String(req.params.id ?? ''),
        input,
      );
      res.status(200).json({ product });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await productsService.remove(
        req.auth!.businessId,
        req.auth!.userId,
        String(req.params.id ?? ''),
      );
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  },

  async uploadImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError(400, 'IMAGE_REQUIRED', 'Please choose a JPEG, PNG, or WebP image file.');
      }
      res.status(201).json({
        imageUrl: `/uploads/products/${req.file.filename}`,
      });
    } catch (err) {
      next(err);
    }
  },
};
