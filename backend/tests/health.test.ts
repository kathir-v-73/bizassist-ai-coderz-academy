import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/client.js';

describe('Phase 1 — Backend skeleton and health check', () => {
  const app = createApp();

  afterAll(async () => {
    await pool.end();
  });

  it('GET /api/health returns database status and non-secret metadata', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
    expect(res.body).not.toHaveProperty('GEMINI_API_KEY');
    expect(res.body).not.toHaveProperty('JWT_SECRET');
    expect(res.body).not.toHaveProperty('DATABASE_URL');
  });

  it('GET /api/non-existent returns standard error envelope', async () => {
    const res = await request(app).get('/api/non-existent');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });
});
