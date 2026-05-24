jest.mock('dotenv', () => ({ config: () => ({ parsed: {} }) }));
jest.mock('dotenv-expand', () => ({ expand: () => undefined }));
process.env.DATABASE_URL = 'postgresql://u:p@h:5432/d';

// Mock file-type to throw so we can cover the catch(e) branch in upload.middleware.ts
jest.mock('file-type', () => ({
  fromBuffer: jest.fn().mockRejectedValue(new Error('detection error')),
}));

import express from 'express';
import request from 'supertest';
import path from 'path';
import { cvUploadMiddleware } from '../../middlewares/upload.middleware';
import { errorHandler } from '../../middlewares/error-handler';

function buildApp() {
  const app = express();
  app.post('/upload', cvUploadMiddleware, (req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe('cvUploadMiddleware (file-type error path)', () => {
  const fix = (n: string) => path.join(__dirname, '..', 'fixtures', n);

  it('forwards error to next when FileType.fromBuffer throws', async () => {
    const res = await request(buildApp())
      .post('/upload')
      .attach('cv', fix('sample.pdf'));
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL');
  });
});
