import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import { productsController } from './products.controller.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(__dirname, '../../../uploads/products');
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const ext = ALLOWED_MIME_EXT[file.mimetype] ?? '.bin';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: {
    fileSize: 2 * 1024 * 1024, // 2 MB max
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const validMimes = Object.keys(ALLOWED_MIME_EXT);
    const validExts = ['.jpg', '.jpeg', '.png', '.webp'];
    if (!validMimes.includes(file.mimetype) || !validExts.includes(ext)) {
      cb(new AppError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, and WebP images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export const productsRouter = Router();

productsRouter.use(requireAuth);

productsRouter.get('/', productsController.list);
productsRouter.get('/:id', productsController.getById);
productsRouter.post('/', requireRole('owner'), productsController.create);
productsRouter.put('/:id', requireRole('owner'), productsController.update);
productsRouter.delete('/:id', requireRole('owner'), productsController.remove);
productsRouter.post(
  '/upload-image',
  requireRole('owner'),
  upload.single('image'),
  productsController.uploadImage,
);
