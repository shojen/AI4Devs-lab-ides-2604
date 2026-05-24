jest.mock('dotenv', () => ({ config: () => ({ parsed: {} }) }));
jest.mock('dotenv-expand', () => ({ expand: () => undefined }));
process.env.DATABASE_URL = 'postgresql://u:p@h:5432/d';

import express from 'express';
import request from 'supertest';
import path from 'path';
import { cvUploadMiddleware } from '../../middlewares/upload.middleware';
import { errorHandler } from '../../middlewares/error-handler';

function buildApp() {
  const app = express();
  app.post('/upload', cvUploadMiddleware, (req, res) => {
    res.json({ ok: true, mime: (req as any).cvMimeType, size: req.file?.size });
  });
  app.use(errorHandler);
  return app;
}

describe('cvUploadMiddleware', () => {
  const fix = (n: string) => path.join(__dirname, '..', 'fixtures', n);

  it('accepts a valid PDF', async () => {
    const res = await request(buildApp())
      .post('/upload')
      .attach('cv', fix('sample.pdf'));
    expect(res.status).toBe(200);
    expect(res.body.mime).toBe('application/pdf');
  });

  it('accepts a valid DOCX', async () => {
    const res = await request(buildApp())
      .post('/upload')
      .attach('cv', fix('sample.docx'));
    expect(res.status).toBe(200);
    expect(res.body.mime).toMatch(/docx|wordprocessingml/);
  });

  it('rejects EXE renamed to .pdf with 415', async () => {
    const res = await request(buildApp())
      .post('/upload')
      .attach('cv', fix('disguised.pdf'));
    expect(res.status).toBe(415);
    expect(res.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });

  it('rejects request without cv field with 400 CV_MISSING', async () => {
    const res = await request(buildApp()).post('/upload');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('CV_MISSING');
  });
});
