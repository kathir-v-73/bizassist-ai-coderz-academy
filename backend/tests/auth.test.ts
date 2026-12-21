import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { pool } from '../src/db/client.js';
import { resetTestDatabase } from './testDb.js';

describe('Phase 2 — Auth, Roles, Business Profile & Tenant Isolation', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await pool.end();
  });

  it('registers owner, sets httpOnly cookie, logs in, reads /me, and logs out', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Karthik Owner',
      email: 'karthik@example.com',
      password: 'Password123!',
      businessName: 'Kaveri Hardware',
      businessCategory: 'Hardware & Plumbing',
    });

    expect(reg.status).toBe(201);
    expect(reg.body.role).toBe('owner');
    expect(reg.body.business.name).toBe('Kaveri Hardware');
    const cookies = reg.headers['set-cookie'];
    expect(Array.isArray(cookies)).toBe(true);
    expect(cookies[0]).toContain('bizassist_token=');
    expect(cookies[0]).toContain('HttpOnly');

    const meWithCookie = await request(app).get('/api/auth/me').set('Cookie', cookies);
    expect(meWithCookie.status).toBe(200);
    expect(meWithCookie.body.user.email).toBe('karthik@example.com');
    expect(meWithCookie.body.role).toBe('owner');

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'karthik@example.com',
      password: 'WrongPassword!',
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'karthik@example.com',
      password: 'Password123!',
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.token).toBeTruthy();

    const logoutRes = await request(app).post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers['set-cookie'][0]).toContain('bizassist_token=;');
  });

  it('rejects expired JWT tokens and invalid request payloads with Zod 400', async () => {
    const expiredToken = jwt.sign(
      { sub: '00000000-0000-0000-0000-000000000000', businessId: 'b1', role: 'owner' },
      env.JWT_SECRET,
      { expiresIn: -10 },
    );

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');

    const invalidReg = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
      businessName: '',
    });
    expect(invalidReg.status).toBe(400);
    expect(invalidReg.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('enforces owner vs staff RBAC and strict tenant isolation', async () => {
    const bizAReg = await request(app).post('/api/auth/register').send({
      name: 'Owner A',
      email: 'ownera@example.com',
      password: 'Password123!',
      businessName: 'Alpha Traders',
      businessCategory: 'Hardware',
    });
    const tokenA = bizAReg.body.token as string;
    const bizAId = bizAReg.body.business.id as string;

    const bizBReg = await request(app).post('/api/auth/register').send({
      name: 'Owner B',
      email: 'ownerb@example.com',
      password: 'Password123!',
      businessName: 'Beta Boutique',
      businessCategory: 'Boutique',
    });
    const tokenB = bizBReg.body.token as string;

    // Owner A adds a staff member
    const addStaff = await request(app)
      .post('/api/business/members')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'Staff Priya',
        email: 'priya@example.com',
        password: 'StaffPassword123!',
        role: 'staff',
      });
    expect(addStaff.status).toBe(201);
    const staffMemberId = addStaff.body.member.id as string;

    // Staff logs in
    const staffLogin = await request(app).post('/api/auth/login').send({
      email: 'priya@example.com',
      password: 'StaffPassword123!',
    });
    expect(staffLogin.status).toBe(200);
    const staffToken = staffLogin.body.token as string;

    // Staff CAN view business profile
    const staffGetBiz = await request(app)
      .get('/api/business')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffGetBiz.status).toBe(200);
    expect(staffGetBiz.body.business.id).toBe(bizAId);

    // Staff CANNOT update business settings or manage members
    const staffPutBiz = await request(app)
      .put('/api/business')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        name: 'Hacked Name',
        slug: 'alpha-traders',
        category: 'Hardware',
        paymentMethods: ['Cash'],
        supportedLanguages: ['English'],
        preferredReplyTone: 'polite',
      });
    expect(staffPutBiz.status).toBe(403);

    const staffListMembers = await request(app)
      .get('/api/business/members')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffListMembers.status).toBe(403);

    // Tenant isolation: Owner B tries to delete Alpha Traders' staff member ID -> 404 (not in B)
    const crossTenantDelete = await request(app)
      .delete(`/api/business/members/${staffMemberId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(crossTenantDelete.status).toBe(404);

    // Tenant isolation: Owner B passes Alpha's businessId in body -> ignored, updates only Beta
    const spoofAttempt = await request(app)
      .put('/api/business')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        businessId: bizAId,
        name: 'Beta Updated',
        slug: 'beta-boutique',
        category: 'Boutique',
        paymentMethods: ['UPI'],
        supportedLanguages: ['English'],
        preferredReplyTone: 'friendly',
      });
    expect(spoofAttempt.status).toBe(200);
    expect(spoofAttempt.body.business.name).toBe('Beta Updated');

    // Verify Alpha Traders was untouched
    const verifyA = await request(app)
      .get('/api/business')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(verifyA.body.business.name).toBe('Alpha Traders');
  });
});
