import { CandidatesRepository } from '../../repositories/candidates.repository';
import prisma from '../../lib/prisma';
import { truncateAll } from './setup';

const repo = new CandidatesRepository(prisma);

const validCandidate = {
  firstName: 'Ana',
  lastName: 'García',
  email: 'ana@example.com',
  phone: null,
  birthDate: null,
  linkedinUrl: null,
  notes: null,
  addressStreet: null,
  addressCity: null,
  addressPostalCode: null,
  addressCountry: null,
};
const validCv = {
  originalName: 'cv.pdf',
  storagePath: '/tmp/x.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 100,
};

describe('CandidatesRepository', () => {
  beforeEach(async () => {
    await truncateAll();
  });
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('createWithRelations persists candidate + CV + relations', async () => {
    const c = await repo.createWithRelations(
      validCandidate,
      [
        {
          institution: 'UPM',
          degree: 'MSc',
          startDate: new Date('2018-09-01'),
          endDate: null,
        },
      ],
      [
        {
          company: 'Acme',
          position: 'Dev',
          description: null,
          startDate: new Date('2020-07-01'),
          endDate: null,
        },
      ],
      validCv,
    );

    expect(c.id).toMatch(/[0-9a-f-]{36}/);
    expect(c.educations).toHaveLength(1);
    expect(c.workExperiences).toHaveLength(1);
    expect(c.cv?.originalName).toBe('cv.pdf');
  });

  it('createWithRelations throws Prisma P2002 on duplicate email', async () => {
    await repo.createWithRelations(validCandidate, [], [], validCv);
    await expect(
      repo.createWithRelations(validCandidate, [], [], {
        ...validCv,
        storagePath: '/tmp/y.pdf',
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('findManyPaginated returns ordered by createdAt DESC with skip/take', async () => {
    for (let i = 0; i < 5; i++) {
      await repo.createWithRelations(
        { ...validCandidate, email: `a${i}@x.com` },
        [],
        [],
        { ...validCv, storagePath: `/tmp/${i}.pdf` },
      );
    }
    const items = await repo.findManyPaginated(0, 3);
    expect(items).toHaveLength(3);
    const all = await repo.findManyPaginated(0, 10);
    expect(all[0].createdAt.getTime()).toBeGreaterThanOrEqual(
      all[4].createdAt.getTime(),
    );
  });

  it('count returns total', async () => {
    for (let i = 0; i < 3; i++) {
      await repo.createWithRelations(
        { ...validCandidate, email: `b${i}@x.com` },
        [],
        [],
        { ...validCv, storagePath: `/tmp/b${i}.pdf` },
      );
    }
    expect(await repo.count()).toBe(3);
  });

  it('findByIdWithCv returns null when not found', async () => {
    expect(
      await repo.findByIdWithCv('00000000-0000-0000-0000-000000000000'),
    ).toBeNull();
  });

  it('findByIdWithCv returns candidate with cv', async () => {
    const created = await repo.createWithRelations(
      validCandidate,
      [],
      [],
      validCv,
    );
    const found = await repo.findByIdWithCv(created.id);
    expect(found?.cv?.storagePath).toBe('/tmp/x.pdf');
  });

  it('deleteById removes candidate and cascades children', async () => {
    const c = await repo.createWithRelations(
      validCandidate,
      [
        {
          institution: 'X',
          degree: 'Y',
          startDate: new Date('2020-01-01'),
          endDate: null,
        },
      ],
      [],
      validCv,
    );
    await repo.deleteById(c.id);
    expect(await repo.findByIdWithCv(c.id)).toBeNull();
    const eduCount = await prisma.education.count({
      where: { candidateId: c.id },
    });
    expect(eduCount).toBe(0);
  });

  it('findCvByCandidateId returns CV row', async () => {
    const c = await repo.createWithRelations(validCandidate, [], [], validCv);
    const cv = await repo.findCvByCandidateId(c.id);
    expect(cv?.storagePath).toBe('/tmp/x.pdf');
  });
});
