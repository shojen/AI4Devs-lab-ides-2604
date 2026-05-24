import request from 'supertest';
import path from 'path';
import { buildApp } from '../../app';
import prisma from '../../lib/prisma';
import { truncateAll } from './setup';

const app = buildApp();

const fix = (n: string) => path.join(__dirname, '..', 'fixtures', n);
const validJson = JSON.stringify({
  firstName: 'Ana',
  lastName: 'García',
  email: 'ana@example.com',
  educations: [
    {
      institution: 'UPM',
      degree: 'MSc',
      startDate: '2018-09-01',
      endDate: '2020-06-30',
    },
  ],
  workExperiences: [
    { company: 'Acme', position: 'Dev', startDate: '2020-07-01' },
  ],
});

describe('POST /api/v1/candidates', () => {
  beforeEach(async () => {
    await truncateAll();
  });
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates a candidate with valid PDF (201)', async () => {
    const res = await request(app)
      .post('/api/v1/candidates')
      .field('candidate', validJson)
      .attach('cv', fix('sample.pdf'));
    expect(res.status).toBe(201);
    expect(res.body.candidate.firstName).toBe('Ana');
    expect(res.body.candidate.cv.downloadUrl).toMatch(
      /\/api\/v1\/candidates\/[0-9a-f-]+\/cv/,
    );
  });

  it('returns 409 EMAIL_TAKEN on duplicate', async () => {
    await request(app)
      .post('/api/v1/candidates')
      .field('candidate', validJson)
      .attach('cv', fix('sample.pdf'));
    const res = await request(app)
      .post('/api/v1/candidates')
      .field('candidate', validJson)
      .attach('cv', fix('sample.pdf'));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('returns 400 VALIDATION_ERROR on bad JSON', async () => {
    const res = await request(app)
      .post('/api/v1/candidates')
      .field(
        'candidate',
        JSON.stringify({ firstName: '', lastName: 'G', email: 'bad' }),
      )
      .attach('cv', fix('sample.pdf'));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 415 for disguised EXE', async () => {
    const res = await request(app)
      .post('/api/v1/candidates')
      .field('candidate', validJson)
      .attach('cv', fix('disguised.pdf'));
    expect(res.status).toBe(415);
  });

  it('returns 400 CV_MISSING when no file attached', async () => {
    const res = await request(app)
      .post('/api/v1/candidates')
      .field('candidate', validJson);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('CV_MISSING');
  });
});

describe('GET /api/v1/candidates', () => {
  beforeEach(async () => {
    await truncateAll();
  });

  it('paginates results', async () => {
    for (let i = 0; i < 12; i++) {
      const json = JSON.stringify({
        firstName: 'A',
        lastName: 'B',
        email: `u${i}@x.com`,
        educations: [],
        workExperiences: [],
      });
      await request(app)
        .post('/api/v1/candidates')
        .field('candidate', json)
        .attach('cv', fix('sample.pdf'));
    }
    const r1 = await request(app).get('/api/v1/candidates?page=1&pageSize=10');
    expect(r1.body.items).toHaveLength(10);
    expect(r1.body.total).toBe(12);
    expect(r1.body.totalPages).toBe(2);
    const r2 = await request(app).get('/api/v1/candidates?page=2&pageSize=10');
    expect(r2.body.items).toHaveLength(2);
  });
});

describe('DELETE /api/v1/candidates/:id', () => {
  beforeEach(async () => {
    await truncateAll();
  });

  it('returns 404 when missing', async () => {
    const res = await request(app).delete(
      '/api/v1/candidates/00000000-0000-0000-0000-000000000000',
    );
    expect(res.status).toBe(404);
  });

  it('returns 204 and removes candidate', async () => {
    const c = await request(app)
      .post('/api/v1/candidates')
      .field('candidate', validJson)
      .attach('cv', fix('sample.pdf'));
    const res = await request(app).delete(
      `/api/v1/candidates/${c.body.candidate.id}`,
    );
    expect(res.status).toBe(204);
    const list = await request(app).get('/api/v1/candidates');
    expect(list.body.total).toBe(0);
  });
});

describe('GET /api/v1/candidates/:id/cv', () => {
  beforeEach(async () => {
    await truncateAll();
  });

  it('returns 404 when candidate missing', async () => {
    const res = await request(app).get(
      '/api/v1/candidates/00000000-0000-0000-0000-000000000000/cv',
    );
    expect(res.status).toBe(404);
  });

  it('streams the PDF', async () => {
    const c = await request(app)
      .post('/api/v1/candidates')
      .field('candidate', validJson)
      .attach('cv', fix('sample.pdf'));
    const res = await request(app).get(
      `/api/v1/candidates/${c.body.candidate.id}/cv`,
    );
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['content-disposition']).toMatch(/attachment/);
  });
});
