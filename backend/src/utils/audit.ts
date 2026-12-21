import crypto from 'node:crypto';
import { db } from '../db/client.js';
import { auditLogs } from '../db/schema.js';

export async function recordAuditLog(params: {
  businessId: string;
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    businessId: params.businessId,
    userId: params.userId ?? null,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId ?? null,
    metadata: params.metadata ?? null,
  });
}
