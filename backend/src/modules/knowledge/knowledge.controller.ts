import type { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import { AppError } from '../../middleware/errorHandler.js';
import { createDocumentSchema, updateDocumentSchema } from './knowledge.schemas.js';
import { knowledgeService } from './knowledge.service.js';

type PdfParseFn = (buffer: Buffer) => Promise<{ text: string }>;

async function extractPdfText(buffer: Buffer): Promise<string> {
  // Import internal implementation to avoid pdf-parse's debug self-test ENOENT on ESM import.
  const mod = (await import('pdf-parse/lib/pdf-parse.js' as string)) as
    | { default?: PdfParseFn }
    | PdfParseFn;
  const parseFn: PdfParseFn = typeof mod === 'function' ? mod : mod.default!;
  const parsed = await parseFn(buffer);
  return parsed.text ?? '';
}

export const knowledgeController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await knowledgeService.list(req.auth!.businessId);
      res.status(200).json({ items });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createDocumentSchema.parse(req.body);
      const result = await knowledgeService.create(
        req.auth!.businessId,
        req.auth!.userId,
        parsed,
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = updateDocumentSchema.parse(req.body);
      const result = await knowledgeService.update(
        req.auth!.businessId,
        req.auth!.userId,
        String(req.params.id ?? ''),
        parsed,
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await knowledgeService.remove(
        req.auth!.businessId,
        req.auth!.userId,
        String(req.params.id ?? ''),
      );
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  },

  async uploadFile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError(400, 'FILE_REQUIRED', 'Please upload a .pdf or .txt file.');
      }

      const ext = path.extname(req.file.originalname).toLowerCase();
      let extractedText = '';
      if (ext === '.txt') {
        extractedText = req.file.buffer.toString('utf-8');
      } else if (ext === '.pdf') {
        extractedText = await extractPdfText(req.file.buffer);
      } else {
        throw new AppError(400, 'INVALID_FILE_TYPE', 'Only .pdf and .txt files are allowed.');
      }

      if (extractedText.trim().length < 5) {
        throw new AppError(
          400,
          'EMPTY_DOCUMENT',
          'Could not extract readable text from the uploaded file.',
        );
      }

      const title =
        typeof req.body?.title === 'string' && req.body.title.trim().length >= 2
          ? req.body.title.trim().slice(0, 180)
          : path.basename(req.file.originalname, ext).slice(0, 180);

      const result = await knowledgeService.create(
        req.auth!.businessId,
        req.auth!.userId,
        {
          title,
          docType: 'file_upload',
          content: extractedText,
        },
        { sourceFilename: path.basename(req.file.originalname) },
      );

      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
};
