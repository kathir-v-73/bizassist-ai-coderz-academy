import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/client.js';
import { resetTestDatabase } from './testDb.js';

describe('Phases 6 & 7 — Feedback, Marketing, Public Form, Analytics & Knowledge Upload', () => {
  const app = createApp();
  let token = '';
  let slug = '';
  let productId = '';

  beforeAll(async () => {
    await resetTestDatabase();
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Owner Test',
      email: 'p1owner@test.example',
      password: 'Password123!',
      businessName: 'P1 Hardware Hub',
      businessCategory: 'Hardware',
    });
    token = reg.body.token as string;
    slug = reg.body.business.slug as string;

    const prod = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'UltraTech OPC Cement 50kg',
        category: 'Cement',
        description: '53 grade Portland cement bag',
        purchasePrice: 340,
        sellingPrice: 395,
        stockQuantity: 5,
        isAvailable: true,
      });
    productId = prod.body.product.id as string;
  });

  afterAll(async () => {
    await pool.end();
  });

  it('validates knowledge file upload (.exe rejected, .txt accepted)', async () => {
    const bad = await request(app)
      .post('/api/knowledge/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('MZ'), {
        filename: 'bad.exe',
        contentType: 'application/octet-stream',
      });
    expect(bad.status).toBe(400);

    const good = await request(app)
      .post('/api/knowledge/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('Shop opens Monday to Saturday from 9 AM to 8 PM.'), {
        filename: 'hours.txt',
        contentType: 'text/plain',
      });
    expect(good.status).toBe(201);
    expect(good.body.document.docType).toBe('file_upload');
    expect(good.body.document.chunkCount).toBeGreaterThanOrEqual(1);
  });

  it('supports public enquiry form safely and drops honeypot spam', async () => {
    const pub = await request(app).get(`/api/public/${slug}`);
    expect(pub.status).toBe(200);
    expect(pub.body.business.name).toBe('P1 Hardware Hub');
    expect(pub.body.business).not.toHaveProperty('email');

    // Honeypot spam silently dropped
    await request(app).post(`/api/public/${slug}/enquiries`).send({
      customerName: 'Bot',
      customerContact: '0000000000',
      message: 'Buy spam links now!',
      website: 'http://spam.example',
    });

    // Valid enquiry saved
    const valid = await request(app).post(`/api/public/${slug}/enquiries`).send({
      customerName: 'Karthik',
      customerContact: 'sample-customer-ref',
      message: 'Do you have 50kg cement bags in stock?',
      website: '',
    });
    expect(valid.status).toBe(201);

    const list = await request(app)
      .get('/api/enquiries')
      .set('Authorization', `Bearer ${token}`);
    expect(list.body.total).toBe(1);
    expect(list.body.items[0].source).toBe('public_form');
  });

  it('analyzes feedback and aggregates sentiment + recurring themes', async () => {
    const fbRes = await request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${token}`)
      .send({
        bulkText:
          'Cement delivery was very late today.\nStaff were super polite and billing was fast.',
      });
    expect(fbRes.status).toBe(201);
    expect(fbRes.body.created).toHaveLength(2);

    const list = await request(app)
      .get('/api/feedback')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.aggregates.total).toBe(2);
    expect(list.body.aggregates.recurringThemes.length).toBeGreaterThan(0);
  });

  it('generates marketing draft without inventing discounts when blank and computes SQL analytics', async () => {
    const promo = await request(app)
      .post('/api/ai/generate-promotion')
      .set('Authorization', `Bearer ${token}`)
      .send({
        productId,
        targetAudience: 'Local builders',
        language: 'english',
        contentType: 'whatsapp_promo',
        tone: 'friendly',
        verifiedDiscount: '',
        saveDraft: true,
      });
    expect(promo.status).toBe(201);
    expect(promo.body.draftText).not.toMatch(/\b\d+%\s*off\b/i);
    expect(promo.body.draftText).not.toContain('340'); // never leaks purchasePrice!

    const overview = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${token}`);
    expect(overview.status).toBe(200);
    expect(overview.body.totalProducts).toBe(1);
    expect(overview.body.lowStockProducts).toHaveLength(1);
    expect(overview.body.totalEnquiries).toBe(1);
  });
});
