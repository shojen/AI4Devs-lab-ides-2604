jest.mock('dotenv', () => ({ config: () => ({ parsed: {} }) }));
jest.mock('dotenv-expand', () => ({ expand: () => undefined }));
process.env.DATABASE_URL = 'postgresql://u:p@h:5432/d';

import { CandidatesRepository } from '../../repositories/candidates.repository';

const mockPrismaCandidate = {
  create: jest.fn(),
  findMany: jest.fn(),
  count: jest.fn(),
  findUnique: jest.fn(),
  delete: jest.fn(),
};
const mockPrismaCandidateCv = {
  findUnique: jest.fn(),
};
const mockPrisma: any = {
  candidate: mockPrismaCandidate,
  candidateCv: mockPrismaCandidateCv,
};

const repo = new CandidatesRepository(mockPrisma);

const candidateData = {
  firstName: 'Ana',
  lastName: 'García',
  email: 'ana@x.com',
  phone: null,
  birthDate: null,
  linkedinUrl: null,
  notes: null,
  addressStreet: null,
  addressCity: null,
  addressPostalCode: null,
  addressCountry: null,
};
const educationData = [
  {
    institution: 'UPM',
    degree: 'CS',
    startDate: new Date('2010-09-01'),
    endDate: null,
  },
];
const workExpData = [
  {
    company: 'Acme',
    position: 'Dev',
    description: null,
    startDate: new Date('2014-01-01'),
    endDate: null,
  },
];
const cvData = {
  originalName: 'cv.pdf',
  storagePath: '/x.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 100,
};

describe('CandidatesRepository', () => {
  beforeEach(() => jest.clearAllMocks());

  it('createWithRelations calls prisma.candidate.create with nested relations', async () => {
    const expected = {
      id: 'u1',
      ...candidateData,
      educations: [],
      workExperiences: [],
      cv: null,
    };
    mockPrismaCandidate.create.mockResolvedValue(expected);
    const result = await repo.createWithRelations(
      candidateData,
      educationData,
      workExpData,
      cvData,
    );
    expect(mockPrismaCandidate.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ...candidateData,
          educations: { create: educationData },
          workExperiences: { create: workExpData },
          cv: { create: cvData },
        }),
        include: { educations: true, workExperiences: true, cv: true },
      }),
    );
    expect(result).toBe(expected);
  });

  it('findManyPaginated calls findMany with skip/take/orderBy/include', async () => {
    const rows = [{ id: 'u1', cv: null }];
    mockPrismaCandidate.findMany.mockResolvedValue(rows);
    const result = await repo.findManyPaginated(10, 5);
    expect(mockPrismaCandidate.findMany).toHaveBeenCalledWith({
      skip: 10,
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { cv: true },
    });
    expect(result).toBe(rows);
  });

  it('count calls prisma.candidate.count', async () => {
    mockPrismaCandidate.count.mockResolvedValue(42);
    const result = await repo.count();
    expect(mockPrismaCandidate.count).toHaveBeenCalled();
    expect(result).toBe(42);
  });

  it('findByIdWithCv calls findUnique with id and correct include', async () => {
    const candidate = {
      id: 'u1',
      cv: null,
      educations: [],
      workExperiences: [],
    };
    mockPrismaCandidate.findUnique.mockResolvedValue(candidate);
    const result = await repo.findByIdWithCv('u1');
    expect(mockPrismaCandidate.findUnique).toHaveBeenCalledWith({
      where: { id: 'u1' },
      include: { educations: true, workExperiences: true, cv: true },
    });
    expect(result).toBe(candidate);
  });

  it('findCvByCandidateId calls candidateCv.findUnique with candidateId', async () => {
    const cv = { id: 'cv1', candidateId: 'u1' };
    mockPrismaCandidateCv.findUnique.mockResolvedValue(cv);
    const result = await repo.findCvByCandidateId('u1');
    expect(mockPrismaCandidateCv.findUnique).toHaveBeenCalledWith({
      where: { candidateId: 'u1' },
    });
    expect(result).toBe(cv);
  });

  it('deleteById calls prisma.candidate.delete with id', async () => {
    mockPrismaCandidate.delete.mockResolvedValue({});
    await repo.deleteById('u1');
    expect(mockPrismaCandidate.delete).toHaveBeenCalledWith({
      where: { id: 'u1' },
    });
  });
});
