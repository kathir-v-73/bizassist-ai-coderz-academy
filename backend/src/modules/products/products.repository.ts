import { and, asc, desc, eq, gte, like, lte, or, sql } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { products } from '../../db/schema.js';
import type { CreateProductInput, ListProductsQuery, UpdateProductInput } from './products.schemas.js';

export const productsRepository = {
  async list(businessId: string, query: ListProductsQuery) {
    const conditions = [eq(products.businessId, businessId)];

    if (query.search) {
      const pattern = `%${query.search}%`;
      conditions.push(
        or(
          like(products.name, pattern),
          like(products.category, pattern),
          like(products.description, pattern),
        )!,
      );
    }

    if (query.category && query.category !== 'all') {
      conditions.push(eq(products.category, query.category));
    }

    if (query.availability === 'available') {
      conditions.push(eq(products.isAvailable, true));
    } else if (query.availability === 'unavailable') {
      conditions.push(eq(products.isAvailable, false));
    } else if (query.availability === 'low_stock') {
      conditions.push(and(gte(products.stockQuantity, 1), lte(products.stockQuantity, 10))!);
    } else if (query.availability === 'out_of_stock') {
      conditions.push(eq(products.stockQuantity, 0));
    }

    const whereClause = and(...conditions);

    const sortCol =
      query.sortBy === 'name'
        ? products.name
        : query.sortBy === 'sellingPrice'
          ? products.sellingPrice
          : query.sortBy === 'stockQuantity'
            ? products.stockQuantity
            : products.createdAt;

    const orderBy = query.sortOrder === 'asc' ? asc(sortCol) : desc(sortCol);
    const offset = (query.page - 1) * query.limit;

    const [items, countRows, categoriesRows] = await Promise.all([
      db.select().from(products).where(whereClause).orderBy(orderBy).limit(query.limit).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(products).where(whereClause),
      db
        .selectDistinct({ category: products.category })
        .from(products)
        .where(eq(products.businessId, businessId))
        .orderBy(asc(products.category)),
    ]);

    const total = Number(countRows[0]?.count ?? 0);
    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
      categories: categoriesRows.map((c) => c.category),
    };
  },

  async findById(businessId: string, id: string) {
    const rows = await db
      .select()
      .from(products)
      .where(and(eq(products.id, id), eq(products.businessId, businessId)))
      .limit(1);
    return rows[0] ?? null;
  },

  async findAllForMatching(businessId: string) {
    return db
      .select({
        id: products.id,
        name: products.name,
        category: products.category,
        description: products.description,
        sellingPrice: products.sellingPrice,
        mrp: products.mrp,
        stockQuantity: products.stockQuantity,
        isAvailable: products.isAvailable,
      })
      .from(products)
      .where(eq(products.businessId, businessId));
  },

  async create(businessId: string, id: string, input: CreateProductInput) {
    await db.insert(products).values({
      id,
      businessId,
      name: input.name,
      category: input.category,
      description: input.description ?? null,
      purchasePrice: input.purchasePrice !== undefined && input.purchasePrice !== null
        ? input.purchasePrice.toFixed(2)
        : null,
      sellingPrice: input.sellingPrice.toFixed(2),
      mrp: input.mrp !== undefined && input.mrp !== null ? input.mrp.toFixed(2) : null,
      stockQuantity: input.stockQuantity,
      isAvailable: input.isAvailable,
      imageUrl: input.imageUrl ?? null,
    });
    return this.findById(businessId, id);
  },

  async update(businessId: string, id: string, input: UpdateProductInput) {
    const patch: Partial<typeof products.$inferInsert> = {};
    if (input.name !== undefined) patch.name = input.name;
    if (input.category !== undefined) patch.category = input.category;
    if (input.description !== undefined) patch.description = input.description ?? null;
    if (input.purchasePrice !== undefined) {
      patch.purchasePrice = input.purchasePrice !== null ? input.purchasePrice.toFixed(2) : null;
    }
    if (input.sellingPrice !== undefined) patch.sellingPrice = input.sellingPrice.toFixed(2);
    if (input.mrp !== undefined) patch.mrp = input.mrp !== null ? input.mrp.toFixed(2) : null;
    if (input.stockQuantity !== undefined) patch.stockQuantity = input.stockQuantity;
    if (input.isAvailable !== undefined) patch.isAvailable = input.isAvailable;
    if (input.imageUrl !== undefined) patch.imageUrl = input.imageUrl ?? null;

    await db
      .update(products)
      .set(patch)
      .where(and(eq(products.id, id), eq(products.businessId, businessId)));
    return this.findById(businessId, id);
  },

  async remove(businessId: string, id: string) {
    await db.delete(products).where(and(eq(products.id, id), eq(products.businessId, businessId)));
  },
};
