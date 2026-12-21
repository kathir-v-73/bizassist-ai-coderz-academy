import { z } from 'zod';

export const createDocumentSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(180),
  docType: z.enum(['text', 'faq', 'policy', 'product_info', 'file_upload']).default('text'),
  question: z.string().trim().max(1000).nullable().optional(),
  content: z.string().trim().min(5, 'Content must be at least 5 characters').max(50000),
});

export const updateDocumentSchema = createDocumentSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  'At least one field is required to update',
);

export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
