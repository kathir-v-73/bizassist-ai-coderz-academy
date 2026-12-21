import { z } from 'zod';

export const ENQUIRY_CATEGORIES = [
  'product_enquiry',
  'price_enquiry',
  'availability_enquiry',
  'delivery_enquiry',
  'order_issue',
  'return_request',
  'complaint',
  'general_enquiry',
  'unclassified',
] as const;

export const ENQUIRY_PRIORITIES = ['low', 'medium', 'high'] as const;
export const ENQUIRY_LANGUAGES = ['english', 'tamil', 'tanglish', 'other'] as const;
export const ENQUIRY_STATUSES = ['new', 'pending', 'in_progress', 'resolved', 'rejected'] as const;
export const ENQUIRY_SOURCES = ['manual', 'public_form', 'whatsapp_paste'] as const;

export const createEnquirySchema = z.object({
  customerName: z.string().trim().max(120).nullable().optional(),
  customerContact: z.string().trim().max(120).nullable().optional(),
  message: z.string().trim().min(2, 'Enquiry message is required').max(4000),
  source: z.enum(ENQUIRY_SOURCES).default('manual'),
  category: z.enum(ENQUIRY_CATEGORIES).optional(),
  priority: z.enum(ENQUIRY_PRIORITIES).optional(),
  language: z.enum(ENQUIRY_LANGUAGES).optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const updateEnquirySchema = z.object({
  customerName: z.string().trim().max(120).nullable().optional(),
  customerContact: z.string().trim().max(120).nullable().optional(),
  category: z.enum(ENQUIRY_CATEGORIES).optional(),
  priority: z.enum(ENQUIRY_PRIORITIES).optional(),
  language: z.enum(ENQUIRY_LANGUAGES).optional(),
  status: z.enum(ENQUIRY_STATUSES).optional(),
  assignedTo: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  needsHumanReview: z.boolean().optional(),
});

export const bulkStatusSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(100),
  status: z.enum(ENQUIRY_STATUSES),
});

export const listEnquiriesQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.string().trim().optional(),
  category: z.string().trim().optional(),
  priority: z.string().trim().optional(),
  language: z.string().trim().optional(),
  source: z.string().trim().optional(),
  needsHumanReview: z.enum(['true', 'false']).optional(),
  overdueOnly: z.enum(['true', 'false']).optional(),
  sortBy: z.enum(['createdAt', 'priority', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

export const createManualReplySchema = z.object({
  draftText: z.string().trim().min(2, 'Reply text is required').max(4000),
  language: z.string().trim().max(32).default('english'),
  approveImmediately: z.boolean().default(false),
});

export const editReplySchema = z.object({
  editedText: z.string().trim().min(2, 'Reply text cannot be empty').max(4000),
});

export const approveReplySchema = z.object({
  editedText: z.string().trim().min(2).max(4000).optional(),
  enquiryStatus: z.enum(ENQUIRY_STATUSES).default('resolved'),
});

export type CreateEnquiryInput = z.infer<typeof createEnquirySchema>;
export type UpdateEnquiryInput = z.infer<typeof updateEnquirySchema>;
export type ListEnquiriesQuery = z.infer<typeof listEnquiriesQuerySchema>;
