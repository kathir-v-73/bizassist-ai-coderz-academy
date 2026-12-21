import crypto from 'node:crypto';
import { AppError } from '../../middleware/errorHandler.js';
import { recordAuditLog } from '../../utils/audit.js';
import { enquiriesRepository } from './enquiries.repository.js';
import type {
  CreateEnquiryInput,
  ListEnquiriesQuery,
  UpdateEnquiryInput,
} from './enquiries.schemas.js';

function wordSet(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9\u0b80-\u0bff]+/)
      .filter((w) => w.length >= 2),
  );
}

function jaccardSimilarity(a: string, b: string): number {
  const sa = wordSet(a);
  const sb = wordSet(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let intersection = 0;
  for (const w of sa) {
    if (sb.has(w)) intersection++;
  }
  return intersection / (sa.size + sb.size - intersection);
}

function isEnquiryOverdue(
  enquiry: { priority: string; status: string; createdAt: Date },
  overdueHours: number,
): boolean {
  if (enquiry.priority !== 'high') return false;
  if (!['new', 'pending'].includes(enquiry.status)) return false;
  return Date.now() - new Date(enquiry.createdAt).getTime() > overdueHours * 3600_000;
}

export const enquiriesService = {
  async list(businessId: string, query: ListEnquiriesQuery) {
    const data = await enquiriesRepository.list(businessId, query);
    return {
      items: data.items.map((e) => ({
        ...e,
        isOverdue: isEnquiryOverdue(e, data.overdueHours),
      })),
      total: data.total,
      page: data.page,
      limit: data.limit,
      totalPages: data.totalPages,
    };
  },

  async getDetail(businessId: string, id: string) {
    const detail = await enquiriesRepository.findDetail(businessId, id);
    if (!detail) {
      throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found.');
    }
    return {
      ...detail,
      enquiry: {
        ...detail.enquiry,
        isOverdue: isEnquiryOverdue(detail.enquiry, detail.overdueHours),
      },
    };
  },

  async create(businessId: string, userId: string | null, input: CreateEnquiryInput) {
    const recent = await enquiriesRepository.findRecentForDuplicateCheck(businessId);
    let possibleDuplicateOf: string | null = null;
    const contactNorm = input.customerContact?.trim().toLowerCase() ?? '';

    for (const prev of recent) {
      const prevContact = prev.customerContact?.trim().toLowerCase() ?? '';
      const sim = jaccardSimilarity(input.message, prev.message);
      if ((contactNorm && prevContact && contactNorm === prevContact && sim >= 0.45) || sim >= 0.8) {
        possibleDuplicateOf = prev.id;
        break;
      }
    }

    const id = crypto.randomUUID();
    const created = await enquiriesRepository.create(businessId, id, input, possibleDuplicateOf);
    if (!created) {
      throw new AppError(500, 'CREATE_FAILED', 'Failed to create enquiry.');
    }

    if (userId) {
      await recordAuditLog({
        businessId,
        userId,
        action: 'ENQUIRY_CREATED',
        entityType: 'enquiry',
        entityId: id,
      });
    }
    return created;
  },

  async update(businessId: string, userId: string, id: string, input: UpdateEnquiryInput) {
    const existing = await enquiriesRepository.findById(businessId, id);
    if (!existing) {
      throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found.');
    }
    const updated = await enquiriesRepository.update(businessId, id, input);
    await recordAuditLog({
      businessId,
      userId,
      action: 'ENQUIRY_UPDATED',
      entityType: 'enquiry',
      entityId: id,
    });
    return updated;
  },

  async bulkUpdateStatus(
    businessId: string,
    userId: string,
    ids: string[],
    status: 'new' | 'pending' | 'in_progress' | 'resolved' | 'rejected',
  ) {
    await enquiriesRepository.bulkUpdateStatus(businessId, ids, status);
    await recordAuditLog({
      businessId,
      userId,
      action: 'ENQUIRY_BULK_STATUS',
      entityType: 'enquiry',
      metadata: { count: ids.length, status },
    });
  },

  async remove(businessId: string, userId: string, id: string) {
    const existing = await enquiriesRepository.findById(businessId, id);
    if (!existing) {
      throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found.');
    }
    await enquiriesRepository.remove(businessId, id);
    await recordAuditLog({
      businessId,
      userId,
      action: 'ENQUIRY_DELETED',
      entityType: 'enquiry',
      entityId: id,
    });
  },

  async createManualReply(
    businessId: string,
    userId: string,
    enquiryId: string,
    draftText: string,
    language: string,
    approveImmediately: boolean,
  ) {
    const enquiry = await enquiriesRepository.findById(businessId, enquiryId);
    if (!enquiry) {
      throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found.');
    }

    const replyId = crypto.randomUUID();
    const now = approveImmediately ? new Date() : null;
    const reply = await enquiriesRepository.insertReply({
      id: replyId,
      businessId,
      enquiryId,
      draftText,
      editedText: null,
      language,
      tone: 'manual',
      status: approveImmediately ? 'approved' : 'draft',
      wasEdited: false,
      missingFacts: [],
      sources: [],
      needsHumanFollowup: false,
      approvedBy: approveImmediately ? userId : null,
      approvedAt: now,
    });

    if (approveImmediately) {
      await enquiriesRepository.update(businessId, enquiryId, { status: 'resolved' });
    }

    return reply;
  },

  async editReply(businessId: string, replyId: string, editedText: string) {
    const existing = await enquiriesRepository.findReplyById(businessId, replyId);
    if (!existing) {
      throw new AppError(404, 'REPLY_NOT_FOUND', 'Reply not found.');
    }
    return enquiriesRepository.updateReplyEdit(businessId, replyId, editedText);
  },

  async approveReply(
    businessId: string,
    userId: string,
    replyId: string,
    editedText: string | undefined,
    enquiryStatus: 'new' | 'pending' | 'in_progress' | 'resolved' | 'rejected',
  ) {
    const existing = await enquiriesRepository.findReplyById(businessId, replyId);
    if (!existing) {
      throw new AppError(404, 'REPLY_NOT_FOUND', 'Reply not found.');
    }

    const finalEditedText = editedText ?? existing.editedText ?? undefined;
    const wasEdited = Boolean(
      finalEditedText && finalEditedText.trim() !== existing.draftText.trim(),
    );

    const updated = await enquiriesRepository.approveReply({
      businessId,
      replyId,
      enquiryId: existing.enquiryId,
      userId,
      editedText: finalEditedText,
      wasEdited,
      enquiryStatus,
    });

    await recordAuditLog({
      businessId,
      userId,
      action: 'REPLY_APPROVED',
      entityType: 'generated_reply',
      entityId: replyId,
      metadata: { wasEdited, enquiryId: existing.enquiryId },
    });

    return updated;
  },

  async rejectReply(businessId: string, userId: string, replyId: string) {
    const existing = await enquiriesRepository.findReplyById(businessId, replyId);
    if (!existing) {
      throw new AppError(404, 'REPLY_NOT_FOUND', 'Reply not found.');
    }
    const updated = await enquiriesRepository.rejectReply(businessId, replyId);
    await recordAuditLog({
      businessId,
      userId,
      action: 'REPLY_REJECTED',
      entityType: 'generated_reply',
      entityId: replyId,
    });
    return updated;
  },
};
