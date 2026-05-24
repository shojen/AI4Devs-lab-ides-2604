jest.mock('dotenv', () => ({ config: () => ({ parsed: {} }) }));
jest.mock('dotenv-expand', () => ({ expand: () => undefined }));
process.env.DATABASE_URL = 'postgresql://u:p@h:5432/d';

import { CandidatesService } from '../../services/candidates.service';
import { NotFoundError, ConflictError } from '../../lib/errors';

const mockRepo: any = {
  createWithRelations: jest.fn(),
  findManyPaginated: jest.fn(),
  count: jest.fn(),
  findByIdWithCv: jest.fn(),
  findCvByCandidateId: jest.fn(),
  deleteById: jest.fn(),
};
const mockStorage: any = {
  save: jest.fn(),
  delete: jest.fn(),
  createReadStream: jest.fn(),
};

const svc = new CandidatesService(mockRepo, mockStorage);

const baseInput = {
  firstName: 'Ana',
  lastName: 'García',
  email: 'ana@x.com',
  phone: null,
  birthDate: null,
  linkedinUrl: null,
  notes: null,
  address: null,
  educations: [],
  workExperiences: [],
};
const cvFile = {
  buffer: Buffer.from('pdf'),
  originalname: 'cv.pdf',
  mimetype: 'application/pdf',
  size: 3,
} as any;

describe('CandidatesService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('createCandidate saves CV then persists; returns view', async () => {
    mockStorage.save.mockResolvedValue({
      storagePath: '/x.pdf',
      originalName: 'cv.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 3,
    });
    mockRepo.createWithRelations.mockResolvedValue({
      id: 'u1',
      ...baseInput,
      addressStreet: null,
      addressCity: null,
      addressPostalCode: null,
      addressCountry: null,
      educations: [],
      workExperiences: [],
      cv: {
        id: 'cv1',
        candidateId: 'u1',
        originalName: 'cv.pdf',
        storagePath: '/x.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 3,
        uploadedAt: new Date(),
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const result = await svc.createCandidate(
      baseInput,
      cvFile,
      'application/pdf',
    );
    expect(mockStorage.save).toHaveBeenCalled();
    expect(mockRepo.createWithRelations).toHaveBeenCalled();
    expect(result.id).toBe('u1');
    expect(result.cv?.downloadUrl).toBe('/api/v1/candidates/u1/cv');
  });

  it('createCandidate rolls back CV file when repo throws', async () => {
    mockStorage.save.mockResolvedValue({
      storagePath: '/x.pdf',
      originalName: 'cv.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 3,
    });
    mockStorage.delete.mockResolvedValue(undefined);
    mockRepo.createWithRelations.mockRejectedValue({ code: 'P2002' });
    await expect(
      svc.createCandidate(baseInput, cvFile, 'application/pdf'),
    ).rejects.toBeDefined();
    expect(mockStorage.delete).toHaveBeenCalledWith('/x.pdf');
  });

  it('listCandidates returns paginated response', async () => {
    mockRepo.count.mockResolvedValue(23);
    mockRepo.findManyPaginated.mockResolvedValue([
      {
        id: '1',
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.com',
        phone: null,
        createdAt: new Date(),
        cv: null,
      },
    ]);
    const r = await svc.listCandidates({ page: 2, pageSize: 10 });
    expect(mockRepo.findManyPaginated).toHaveBeenCalledWith(10, 10);
    expect(r.total).toBe(23);
    expect(r.page).toBe(2);
    expect(r.totalPages).toBe(3);
    expect(r.items[0].id).toBe('1');
  });

  it('deleteCandidate throws NotFoundError when missing', async () => {
    mockRepo.findByIdWithCv.mockResolvedValue(null);
    await expect(svc.deleteCandidate('id')).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('deleteCandidate deletes CV file then row', async () => {
    mockRepo.findByIdWithCv.mockResolvedValue({
      id: 'u1',
      cv: { storagePath: '/x.pdf' },
    });
    await svc.deleteCandidate('u1');
    expect(mockStorage.delete).toHaveBeenCalledWith('/x.pdf');
    expect(mockRepo.deleteById).toHaveBeenCalledWith('u1');
  });

  it('getCv throws NotFoundError when CV row missing', async () => {
    mockRepo.findCvByCandidateId.mockResolvedValue(null);
    await expect(svc.getCv('id')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('getCv returns stream + metadata when present', async () => {
    mockRepo.findCvByCandidateId.mockResolvedValue({
      storagePath: '/x.pdf',
      mimeType: 'application/pdf',
      originalName: 'cv.pdf',
      sizeBytes: 10,
    });
    mockStorage.createReadStream.mockReturnValue('stream-obj');
    const r = await svc.getCv('u1');
    expect(r.stream).toBe('stream-obj');
    expect(r.metadata.mimeType).toBe('application/pdf');
  });

  it('getCv throws NotFoundError CV_FILE_MISSING when createReadStream throws', async () => {
    mockRepo.findCvByCandidateId.mockResolvedValue({
      storagePath: '/missing.pdf',
      mimeType: 'application/pdf',
      originalName: 'cv.pdf',
      sizeBytes: 10,
    });
    mockStorage.createReadStream.mockImplementation(() => {
      throw new Error('ENOENT: file missing');
    });
    await expect(svc.getCv('u1')).rejects.toMatchObject({
      code: 'CV_FILE_MISSING',
    });
  });

  it('createCandidate re-throws non-P2002 errors after rollback', async () => {
    mockStorage.save.mockResolvedValue({
      storagePath: '/x.pdf',
      originalName: 'cv.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 3,
    });
    mockStorage.delete.mockResolvedValue(undefined);
    const dbError = new Error('DB connection lost');
    mockRepo.createWithRelations.mockRejectedValue(dbError);
    await expect(
      svc.createCandidate(baseInput, cvFile, 'application/pdf'),
    ).rejects.toBe(dbError);
    expect(mockStorage.delete).toHaveBeenCalledWith('/x.pdf');
  });

  it('createCandidate maps view with educations, workExperiences, and address', async () => {
    mockStorage.save.mockResolvedValue({
      storagePath: '/x.pdf',
      originalName: 'cv.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 3,
    });
    mockRepo.createWithRelations.mockResolvedValue({
      id: 'u2',
      firstName: 'Ana',
      lastName: 'García',
      email: 'ana@x.com',
      phone: '123',
      birthDate: new Date('1990-01-15'),
      linkedinUrl: 'https://li.com',
      notes: 'note',
      addressStreet: 'Calle 1',
      addressCity: 'Madrid',
      addressPostalCode: '28001',
      addressCountry: 'ES',
      educations: [
        {
          id: 'e1',
          institution: 'UPM',
          degree: 'CS',
          startDate: new Date('2010-09-01'),
          endDate: new Date('2014-06-30'),
        },
      ],
      workExperiences: [
        {
          id: 'w1',
          company: 'Acme',
          position: 'Dev',
          description: 'coding',
          startDate: new Date('2014-09-01'),
          endDate: null,
        },
      ],
      cv: {
        id: 'cv2',
        candidateId: 'u2',
        originalName: 'cv.pdf',
        storagePath: '/x.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 3,
        uploadedAt: new Date(),
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const inputWithRelations = {
      ...baseInput,
      phone: '123',
      birthDate: '1990-01-15',
      linkedinUrl: 'https://li.com',
      notes: 'note',
      address: {
        street: 'Calle 1',
        city: 'Madrid',
        postalCode: '28001',
        country: 'ES',
      },
      educations: [
        {
          institution: 'UPM',
          degree: 'CS',
          startDate: '2010-09-01',
          endDate: '2014-06-30',
        },
      ],
      workExperiences: [
        {
          company: 'Acme',
          position: 'Dev',
          description: 'coding',
          startDate: '2014-09-01',
          endDate: null,
        },
      ],
    };
    const result = await svc.createCandidate(
      inputWithRelations as any,
      cvFile,
      'application/pdf',
    );
    expect(result.address?.city).toBe('Madrid');
    expect(result.educations).toHaveLength(1);
    expect(result.educations[0].institution).toBe('UPM');
    expect(result.workExperiences).toHaveLength(1);
    expect(result.workExperiences[0].company).toBe('Acme');
    expect(result.workExperiences[0].endDate).toBeNull();
  });

  it('deleteCandidate deletes row when candidate has no CV', async () => {
    mockRepo.findByIdWithCv.mockResolvedValue({ id: 'u1', cv: null });
    await svc.deleteCandidate('u1');
    expect(mockStorage.delete).not.toHaveBeenCalled();
    expect(mockRepo.deleteById).toHaveBeenCalledWith('u1');
  });

  it('listCandidates includes cv download url when cv is present', async () => {
    mockRepo.count.mockResolvedValue(1);
    mockRepo.findManyPaginated.mockResolvedValue([
      {
        id: '1',
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.com',
        phone: null,
        createdAt: new Date(),
        cv: { originalName: 'cv.pdf' },
      },
    ]);
    const r = await svc.listCandidates({ page: 1, pageSize: 10 });
    expect(r.items[0].cv?.downloadUrl).toBe('/api/v1/candidates/1/cv');
  });
});
