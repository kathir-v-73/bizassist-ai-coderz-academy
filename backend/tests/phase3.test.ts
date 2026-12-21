import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/client.js';
import { resetTestDatabase } from './testDb.js';

describe('Phase 3 — Products & Enquiries CRUD, RBAC, Upload & Tenant Isolation', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await pool.end();
  });

  async function setupBusinessWithStaff() {
    const ownerRes = await request(app).post('/api/auth/register').send({
      name: 'Owner One',
      email: 'owner1@example.com',
      password: 'Password123!',
      businessName: 'Kaveri Hardware',
      businessCategory: 'Hardware',
    });
    const ownerToken = ownerRes.body.token as string;

    await request(app)
      .post('/api/business/members')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Staff One',
        email: 'staff1@example.com',
        password: 'StaffPassword123!',
        role: 'staff',
      });

    const staffLogin = await request(app).post('/api/auth/login').send({
      email: 'staff1@example.com',
      password: 'StaffPassword123!',
    });

    const otherBiz = await request(app).post('/api/auth/register').send({
      name: 'Owner Two',
      email: 'owner2@example.com',
      password: 'Password123!',
      businessName: 'Other Shop',
      businessCategory: 'Boutique',
    });

    return {
      ownerToken,
      staffToken: staffLogin.body.token as string,
      otherToken: otherBiz.body.token as string,
    };
  }

  it('supports products CRUD, hides purchasePrice from staff, and validates uploads', async () => {
    const { ownerToken, staffToken, otherToken } = await setupBusinessWithStaff();

    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Finolex PVC Pipe 1 inch 3m',
        category: 'Pipes & Fittings',
        description: 'Heavy duty pressure PVC pipe',
        purchasePrice: 210,
        sellingPrice: 280,
        mrp: 310,
        stockQuantity: 45,
        isAvailable: true,
      });

    expect(created.status).toBe(201);
    expect(created.body.product.purchasePrice).toBe('210.00');
    const prodId = created.body.product.id as string;

    // Staff can list & view, but purchasePrice is stripped
    const staffList = await request(app)
      .get('/api/products?search=Finolex')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffList.status).toBe(200);
    expect(staffList.body.items).toHaveLength(1);
    expect(staffList.body.items[0].purchasePrice).toBeUndefined();

    // Staff cannot delete product
    const staffDel = await request(app)
      .delete(`/api/products/${prodId}`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffDel.status).toBe(403);

    // Cross-tenant cannot read or delete product
    const otherRead = await request(app)
      .get(`/api/products/${prodId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(otherRead.status).toBe(404);

    // Reject invalid file upload (.txt)
    const badUpload = await request(app)
      .post('/api/products/upload-image')
      .set('Authorization', `Bearer ${ownerToken}`)
      .attach('image', Buffer.from('not an image'), {
        filename: 'evil.txt',
        contentType: 'text/plain',
      });
    expect(badUpload.status).toBe(400);

    // Accept valid PNG upload
    const tinyPng = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex',
    );
    const goodUpload = await request(app)
      .post('/api/products/upload-image')
      .set('Authorization', `Bearer ${ownerToken}`)
      .attach('image', tinyPng, {
        filename: 'pipe.png',
        contentType: 'image/png',
      });
    expect(goodUpload.status).toBe(201);
    expect(goodUpload.body.imageUrl).toMatch(/^\/uploads\/products\/.*\.png$/);
  });

  it('supports enquiries CRUD, duplicate detection, bulk status, and manual reply approval', async () => {
    const { ownerToken, staffToken } = await setupBusinessWithStaff();

    const enq1 = await request(app)
      .post('/api/enquiries')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        customerName: 'Ramesh',
        customerContact: 'sample-contact-01',
        message: 'PVC pipe 1 inch stock irukka? Price enna?',
        source: 'whatsapp_paste',
        priority: 'high',
        language: 'tanglish',
      });
    expect(enq1.status).toBe(201);
    const enq1Id = enq1.body.enquiry.id as string;

    // Near-duplicate from same contact triggers possibleDuplicateOf
    const enq2 = await request(app)
      .post('/api/enquiries')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        customerName: 'Ramesh',
        customerContact: 'sample-contact-01',
        message: 'PVC pipe 1 inch stock irukka? Price enna please?',
        source: 'whatsapp_paste',
      });
    expect(enq2.status).toBe(201);
    expect(enq2.body.enquiry.possibleDuplicateOf).toBe(enq1Id);

    // Bulk status update
    const bulk = await request(app)
      .patch('/api/enquiries/bulk-status')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ ids: [enq2.body.enquiry.id], status: 'pending' });
    expect(bulk.status).toBe(200);

    // Manual reply + approve updates enquiry to resolved
    const manualReply = await request(app)
      .post(`/api/enquiries/${enq1Id}/replies`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        draftText: 'Yes sir, 1 inch Finolex PVC pipe is in stock at Rs. 280 per 3m length.',
        language: 'tanglish',
      });
    expect(manualReply.status).toBe(201);
    const replyId = manualReply.body.reply.id as string;

    const approved = await request(app)
      .post(`/api/replies/${replyId}/approve`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        editedText: 'Vanakkam sir, 1 inch Finolex PVC pipe is in stock at Rs. 280 per 3m length.',
        enquiryStatus: 'resolved',
      });
    expect(approved.status).toBe(200);
    expect(approved.body.reply.status).toBe('approved');
    expect(approved.body.reply.wasEdited).toBe(true);

    const detail = await request(app)
      .get(`/api/enquiries/${enq1Id}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.enquiry.status).toBe('resolved');
    expect(detail.body.replies).toHaveLength(1);
  });
});
