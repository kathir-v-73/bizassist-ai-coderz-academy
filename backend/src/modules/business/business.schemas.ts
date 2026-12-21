import { z } from 'zod';

export const updateBusinessSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  category: z.string().trim().min(2).max(100),
  description: z.string().trim().max(2000).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  email: z.string().trim().email().max(191).nullable().optional().or(z.literal('')),
  openingHours: z.string().trim().max(500).nullable().optional(),
  deliveryPolicy: z.string().trim().max(2000).nullable().optional(),
  returnPolicy: z.string().trim().max(2000).nullable().optional(),
  paymentMethods: z.array(z.string().trim().min(1)).min(1),
  supportedLanguages: z.array(z.string().trim().min(1)).min(1),
  preferredReplyTone: z.string().trim().min(2).max(64),
  whatsappNumber: z.string().trim().max(40).nullable().optional(),
  overdueHours: z.coerce.number().int().min(1).max(168).default(4),
});

export const addMemberSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(191),
  password: z.string().min(8).max(128),
  role: z.enum(['owner', 'staff']).default('staff'),
});

export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;
