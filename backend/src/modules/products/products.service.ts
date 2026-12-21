import crypto from 'node:crypto';
import type { MemberRole } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import { recordAuditLog } from '../../utils/audit.js';
import { productsRepository } from './products.repository.js';
import type { CreateProductInput, ListProductsQuery, UpdateProductInput } from './products.schemas.js';

function sanitizeProductForRole<T extends { purchasePrice: string | null }>(
  product: T,
  role: MemberRole,
): Omit<T, 'purchasePrice'> & { purchasePrice?: string | null } {
  if (role === 'owner') {
    return product;
  }
  const { purchasePrice: _hidden, ...rest } = product;
  return rest;
}

export const productsService = {
  async list(businessId: string, role: MemberRole, query: ListProductsQuery) {
    const result = await productsRepository.list(businessId, query);
    return {
      ...result,
      items: result.items.map((item) => sanitizeProductForRole(item, role)),
    };
  },

  async getById(businessId: string, role: MemberRole, id: string) {
    const product = await productsRepository.findById(businessId, id);
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }
    return sanitizeProductForRole(product, role);
  },

  async create(businessId: string, userId: string, role: MemberRole, input: CreateProductInput) {
    const id = crypto.randomUUID();
    const created = await productsRepository.create(businessId, id, input);
    if (!created) {
      throw new AppError(500, 'CREATE_FAILED', 'Failed to create product.');
    }
    await recordAuditLog({
      businessId,
      userId,
      action: 'PRODUCT_CREATED',
      entityType: 'product',
      entityId: id,
    });
    return sanitizeProductForRole(created, role);
  },

  async update(
    businessId: string,
    userId: string,
    role: MemberRole,
    id: string,
    input: UpdateProductInput,
  ) {
    const existing = await productsRepository.findById(businessId, id);
    if (!existing) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }
    const updated = await productsRepository.update(businessId, id, input);
    await recordAuditLog({
      businessId,
      userId,
      action: 'PRODUCT_UPDATED',
      entityType: 'product',
      entityId: id,
    });
    return sanitizeProductForRole(updated!, role);
  },

  async remove(businessId: string, userId: string, id: string) {
    const existing = await productsRepository.findById(businessId, id);
    if (!existing) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }
    await productsRepository.remove(businessId, id);
    await recordAuditLog({
      businessId,
      userId,
      action: 'PRODUCT_DELETED',
      entityType: 'product',
      entityId: id,
    });
  },

  /**
   * Matches an AI-extracted product hint against verified DB products using
   * substring + token overlap scoring. Never reads or exposes purchasePrice.
   */
  async matchVerifiedProduct(businessId: string, productHint: string | null | undefined) {
    if (!productHint || productHint.trim().length < 2) {
      return null;
    }
    const allProducts = await productsRepository.findAllForMatching(businessId);
    const normalizedHint = productHint.toLowerCase().trim();
    const hintTokens = normalizedHint.split(/[^a-z0-9]+/).filter((t) => t.length >= 2);

    let bestScore = 0;
    let bestProduct: (typeof allProducts)[number] | null = null;

    for (const prod of allProducts) {
      const hay = `${prod.name} ${prod.category}`.toLowerCase();
      let score = 0;
      if (prod.name.toLowerCase() === normalizedHint) {
        score = 1.0;
      } else if (prod.name.toLowerCase().includes(normalizedHint)) {
        score = 0.85;
      } else if (normalizedHint.includes(prod.name.toLowerCase())) {
        score = 0.8;
      } else if (hintTokens.length > 0) {
        const matchedTokens = hintTokens.filter((t) => hay.includes(t)).length;
        score = matchedTokens / hintTokens.length;
      }
      if (score > bestScore) {
        bestScore = score;
        bestProduct = prod;
      }
    }

    return bestScore >= 0.4 ? bestProduct : null;
  },
};
