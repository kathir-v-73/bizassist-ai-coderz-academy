import { Router } from 'express';
import path from 'node:path';
import multer from 'multer';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import { knowledgeController } from './knowledge.controller.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedMimes = ['application/pdf', 'text/plain'];
    const allowedExts = ['.pdf', '.txt'];
    if (!allowedMimes.includes(file.mimetype) || !allowedExts.includes(ext)) {
      cb(new AppError(400, 'INVALID_FILE_TYPE', 'Only .pdf and .txt knowledge files are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export const knowledgeRouter = Router();

knowledgeRouter.use(requireAuth);

knowledgeRouter.get('/', knowledgeController.list);
knowledgeRouter.post('/', knowledgeController.create);
knowledgeRouter.put('/:id', knowledgeController.update);
knowledgeRouter.delete('/:id', requireRole('owner'), knowledgeController.remove);
knowledgeRouter.post('/upload', upload.single('file'), knowledgeController.uploadFile);
